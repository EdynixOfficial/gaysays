import { auth, googleProvider, db } from './firebase';
import { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from 'firebase/auth';
import { collection, query, where, getDocs, doc, setDoc, updateDoc, getDoc, deleteDoc } from 'firebase/firestore';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email || undefined,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let currentUser: any = null;
let authMode: 'login' | 'signup' = 'login';

(window as any).getCurrentUser = () => currentUser;

(window as any).showLoginModal = () => {
  document.getElementById('loginModal')?.classList.remove('hidden');
};

(window as any).closeLoginModal = () => {
  document.getElementById('loginModal')?.classList.add('hidden');
};

(window as any).toggleAuthMode = () => {
  authMode = authMode === 'login' ? 'signup' : 'login';
  const title = document.getElementById('loginModalTitle');
  const desc = document.getElementById('loginModalDesc');
  const submitBtn = document.getElementById('loginSubmitBtn');
  const toggleText = document.getElementById('loginToggleText');
  const toggleBtn = document.getElementById('loginToggleBtn');

  if (authMode === 'signup') {
    if (title) title.innerText = 'Create Edynix Account';
    if (desc) desc.innerText = 'Join the future of game editing';
    if (submitBtn) submitBtn.innerText = 'Sign Up';
    if (toggleText) toggleText.innerText = 'Already have an account?';
    if (toggleBtn) toggleBtn.innerText = 'Login';
  } else {
    if (title) title.innerText = 'Login to Edynix';
    if (desc) desc.innerText = 'Access your clips and AI tools';
    if (submitBtn) submitBtn.innerText = 'Login';
    if (toggleText) toggleText.innerText = "Don't have an account?";
    if (toggleBtn) toggleBtn.innerText = 'Sign Up';
  }
};

(window as any).handleGoogleLogin = async () => {
  try {
    await signInWithPopup(auth, googleProvider);
    (window as any).closeLoginModal();
  } catch (error) {
    console.error('Google Login error:', error);
    alert('Google Login failed. Please try again.');
  }
};

(window as any).handleEmailAuth = async () => {
  const email = (document.getElementById('loginEmail') as HTMLInputElement).value.trim();
  const password = (document.getElementById('loginPassword') as HTMLInputElement).value;

  if (!email || !password) {
    alert('Please enter both email and password.');
    return;
  }

  try {
    if (authMode === 'login') {
      await signInWithEmailAndPassword(auth, email, password);
    } else {
      await createUserWithEmailAndPassword(auth, email, password);
    }
    (window as any).closeLoginModal();
  } catch (error: any) {
    console.error('Email Auth error:', error);
    alert(error.message || 'Authentication failed.');
  }
};

(window as any).handleLogout = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Logout error:', error);
  }
};

onAuthStateChanged(auth, async (user) => {
  console.log('Auth state changed in auth-logic.ts:', user ? user.uid : 'no user');
  currentUser = user;
  const authNavItem = document.getElementById('authNavItem');
  const userDropdown = document.getElementById('userDropdown');
  const displayUsername = document.getElementById('displayUsername');
  const usernameModal = document.getElementById('usernameModal');

  if (user) {
    // Check if user has a profile
    try {
      const userSnap = await getDoc(doc(db, 'users', user.uid));
      if (!userSnap.exists()) {
        // Show username modal if they don't have a profile yet
        usernameModal?.classList.remove('hidden');
      } else {
        const userData = userSnap.data();
        if (authNavItem) authNavItem.innerText = userData.username || 'User';
        if (displayUsername) displayUsername.innerText = `@${userData.username || 'user'}`;
        
        if (authNavItem) {
          authNavItem.onclick = (e) => {
            e.stopPropagation();
            userDropdown?.classList.toggle('hidden');
          };
        }
      }
    } catch (err) {
      console.error('Error checking user profile:', err);
    }
  } else {
    if (authNavItem) {
      authNavItem.innerText = 'Login';
      authNavItem.onclick = () => (window as any).showLoginModal();
    }
    userDropdown?.classList.add('hidden');
    usernameModal?.classList.add('hidden');
  }
});

// Close dropdown when clicking outside
window.addEventListener('click', () => {
  const userDropdown = document.getElementById('userDropdown');
  if (userDropdown) userDropdown.classList.add('hidden');
});

(window as any).saveUsername = async () => {
  const usernameInput = document.getElementById('usernameInput') as HTMLInputElement;
  const username = usernameInput.value.trim();
  if (!username) {
    alert('Please enter a username.');
    return;
  }

  if (!currentUser) return;

  try {
    await setDoc(doc(db, 'users', currentUser.uid), {
      uid: currentUser.uid,
      username: username,
      email: currentUser.email,
      createdAt: new Date().toISOString()
    });
    document.getElementById('usernameModal').classList.add('hidden');
    // Refresh auth state UI
    const authNavItem = document.getElementById('authNavItem');
    const displayUsername = document.getElementById('displayUsername');
    authNavItem.innerText = username;
    displayUsername.innerText = `@${username}`;
    authNavItem.onclick = (e) => {
      e.stopPropagation();
      document.getElementById('userDropdown').classList.toggle('hidden');
    };
    alert('Username saved successfully!');
  } catch (err) {
    console.error('Error saving username:', err);
    alert('Failed to save username. Please try again.');
  }
};

(window as any).showClips = async () => {
  (window as any).hideAll();
  document.getElementById("clipsPage").classList.remove("hidden");
  const clipsList = document.getElementById("clipsList");
  clipsList.innerHTML = '<p>Loading your clips...</p>';

  if (!currentUser) {
    clipsList.innerHTML = '<p>Please login to view your saved clips. You can still create clips without logging in, but they won\'t be saved.</p>';
    return;
  }

  try {
    console.log('Fetching clips for user:', currentUser.uid);
    const q = query(collection(db, 'clips'), where('userId', '==', currentUser.uid));
    const querySnapshot = await getDocs(q).catch(err => {
      handleFirestoreError(err, OperationType.LIST, 'clips');
      throw err;
    });
    console.log('Found clips:', querySnapshot.size);
    clipsList.innerHTML = '';
    if (querySnapshot.empty) {
      clipsList.innerHTML = '<p>No saved clips found.</p>';
      return;
    }
    querySnapshot.forEach((docSnap) => {
      const clip = docSnap.data();
      const clipId = docSnap.id;
      const clipEl = document.createElement('div');
      clipEl.className = 'game-card';
      clipEl.style.flexDirection = 'column';
      clipEl.style.alignItems = 'flex-start';
      clipEl.innerHTML = `
        ${clip.thumbnail ? `<img src="${clip.thumbnail}" style="width:100%; aspect-ratio:16/9; object-fit:cover; margin-bottom:12px; border-radius:4px;">` : ''}
        <div class="gc-name" style="margin:0; text-align:left;">${clip.name}</div>
        <div class="gc-desc" style="margin:4px 0 0 0; text-align:left;">Game: ${clip.game || 'Unknown'}</div>
        <div class="gc-desc" style="margin:2px 0 0 0; text-align:left; font-size:10px; opacity:0.5;">${new Date(clip.createdAt).toLocaleDateString()}</div>
        <div style="display:flex; gap:8px; width:100%; margin-top:12px;">
          <button class="secondary-btn rename-btn" style="flex:1; font-size:10px; padding:6px;">Rename</button>
          <button class="secondary-btn delete-btn" style="flex:1; font-size:10px; padding:6px; color:#ff4444; border-color:rgba(255,68,68,0.3);">Delete</button>
        </div>
      `;
      
      (clipEl.querySelector('.rename-btn') as HTMLElement).onclick = async (e) => {
        e.stopPropagation();
        const newName = prompt("Enter new name:", clip.name);
        if (newName) {
          try {
            await updateDoc(doc(db, 'clips', clipId), { name: newName });
            (window as any).showClips();
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, `clips/${clipId}`);
          }
        }
      };

      (clipEl.querySelector('.delete-btn') as HTMLElement).onclick = async (e) => {
        e.stopPropagation();
        if (confirm("Are you sure you want to delete this clip?")) {
          try {
            await deleteDoc(doc(db, 'clips', clipId));
            (window as any).showClips();
          } catch (err) {
            handleFirestoreError(err, OperationType.DELETE, `clips/${clipId}`);
          }
        }
      };

      clipsList.appendChild(clipEl);
    });
  } catch (error) {
    console.error('Error fetching clips:', error);
    clipsList.innerHTML = '<p>Error loading clips.</p>';
  }
};

// Removed legacy saveClipToAccount

// Removed startEditing as all games now use the React clipper
