import React from 'react';
import { useNavigate } from 'react-router-dom';

export const AdminSetup: React.FC = () => {
  const navigate = useNavigate();
  
  React.useEffect(() => {
    navigate('/login');
  }, [navigate]);

  return null;
};