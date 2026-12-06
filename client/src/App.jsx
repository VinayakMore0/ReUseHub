import { Routes, Route, Outlet } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import ItemDetails from './pages/ItemDetails';
import ItemForm from './pages/ItemForm';
import MyListings from './pages/MyListings';
import Saved from './pages/Saved';
import Requests from './pages/Requests';
import Profile from './pages/Profile';
import PublicProfile from './pages/PublicProfile';
import AdminDashboard from './pages/AdminDashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';

// Every page except Home sits inside a centred container (Home has a full-width banner)
function PageLayout() {
  return (
    <div className="container page">
      <Outlet />
    </div>
  );
}

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Navbar />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route element={<PageLayout />}>
            <Route path="/items/:id" element={<ItemDetails />} />
            <Route path="/users/:id" element={<PublicProfile />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route path="/items/new" element={<ProtectedRoute><ItemForm /></ProtectedRoute>} />
            <Route path="/items/:id/edit" element={<ProtectedRoute><ItemForm /></ProtectedRoute>} />
            <Route path="/saved" element={<ProtectedRoute><Saved /></ProtectedRoute>} />
            <Route path="/my-listings" element={<ProtectedRoute><MyListings /></ProtectedRoute>} />
            <Route path="/requests" element={<ProtectedRoute><Requests /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </main>
      <footer className="site-footer container">
        ReUseHub is a college mini project built with MongoDB, Express, React and Node.
      </footer>
    </>
  );
}
