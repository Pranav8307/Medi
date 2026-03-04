// Toast notification system
let toastContainer = null;

const getToastContainer = () => {
  if (toastContainer) return toastContainer;

  toastContainer = document.getElementById('toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
    `;
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
};

const createToastElement = (message, type = 'info', duration = 4000) => {
  const toast = document.createElement('div');
  
  const bgColor = {
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
    info: '#3b82f6',
  }[type] || '#3b82f6';

  toast.style.cssText = `
    padding: 12px 16px;
    border-radius: 8px;
    background-color: ${bgColor};
    color: white;
    font-weight: 500;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    max-width: 400px;
    word-wrap: break-word;
    animation: slideIn 0.3s ease-in-out;
  `;
  
  toast.textContent = message;

  if (duration > 0) {
    setTimeout(() => {
      toast.style.animation = 'slideOut 0.3s ease-in-out';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  return toast;
};

export const toast = {
  success: (message, duration = 4000) => {
    const container = getToastContainer();
    const toast = createToastElement(message, 'success', duration);
    container.appendChild(toast);
  },
  error: (message, duration = 5000) => {
    const container = getToastContainer();
    const toast = createToastElement(message, 'error', duration);
    container.appendChild(toast);
  },
  warning: (message, duration = 4000) => {
    const container = getToastContainer();
    const toast = createToastElement(message, 'warning', duration);
    container.appendChild(toast);
  },
  info: (message, duration = 4000) => {
    const container = getToastContainer();
    const toast = createToastElement(message, 'info', duration);
    container.appendChild(toast);
  },
};

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(400px);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(400px);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);

export default toast;
