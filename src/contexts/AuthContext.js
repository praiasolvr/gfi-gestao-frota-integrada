import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Buscar dados do usuário no Firestore
  const fetchUserData = useCallback(async (firebaseUser) => {
    if (!firebaseUser) {
      setUser(null);
      return null;
    }

    try {
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
      if (userDoc.exists()) {
        const userData = { id: firebaseUser.uid, ...userDoc.data() };
        setUser(userData);
        return userData;
      } else {
        // Usuário existe no Auth mas não no Firestore - criar documento
        const newUserData = {
          name: firebaseUser.displayName || firebaseUser.email.split('@')[0],
          email: firebaseUser.email,
          role: 'soltador', // Role padrão
          createdAt: serverTimestamp()
        };
        await setDoc(doc(db, 'users', firebaseUser.uid), newUserData);
        const userData = { id: firebaseUser.uid, ...newUserData };
        setUser(userData);
        return userData;
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      await fetchUserData(firebaseUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [fetchUserData]);

  const login = async (email, password) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const userData = await fetchUserData(userCredential.user);
    return userData;
  };

  const register = async (name, email, password, role = 'soltador') => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    
    // Criar documento do usuário no Firestore
    const userData = {
      name,
      email,
      role,
      createdAt: serverTimestamp()
    };
    
    await setDoc(doc(db, 'users', userCredential.user.uid), userData);
    
    const fullUserData = { id: userCredential.user.uid, ...userData };
    setUser(fullUserData);
    return fullUserData;
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
  };

  const value = {
    user,
    loading,
    login,
    logout,
    register,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isProgramador: user?.role === 'programador' || user?.role === 'admin',
    isSoltador: user?.role === 'soltador',
    isFiscal: user?.role === 'fiscal'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
