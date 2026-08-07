import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ role, children }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    // Send users to their correct dashboard if they hit the wrong one.
    return <Navigate to={user.role === "instructor" ? "/instructor" : "/student"} replace />;
  }
  return children;
}
