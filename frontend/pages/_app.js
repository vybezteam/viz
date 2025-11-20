import '../styles/globals.css';
import { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import axios from 'axios';

function MyApp({ Component, pageProps }) {
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    axios.get('/api/me', { withCredentials: true })
      .then(() => setLoggedIn(true))
      .catch(() => setLoggedIn(false));
  }, []);

  return (
    <div className="flex">
      {loggedIn && <Sidebar />}
      <div className={loggedIn ? 'ml-56 flex-1' : 'flex-1'}>
        <Component {...pageProps} />
      </div>
    </div>
  );
}

export default MyApp;
