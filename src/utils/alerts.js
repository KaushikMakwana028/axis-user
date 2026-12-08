import Swal from 'sweetalert2';

const BASE_COLORS = {
  confirmButtonColor: '#ff6b35',
  cancelButtonColor: '#64748b',
};

const Toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 3200,
  timerProgressBar: true,
  customClass: {
    popup: 'axis-swal-toast',
    title: 'axis-swal-toast-title',
  },
  didOpen: (toastEl) => {
    toastEl.addEventListener('mouseenter', Swal.stopTimer);
    toastEl.addEventListener('mouseleave', Swal.resumeTimer);
  },
});

export function showToast(icon = 'success', title = '', text = '') {
  return Toast.fire({
    icon,
    title,
    text: text || undefined,
  });
}

export function showSuccess(title, text = '') {
  return Swal.fire({
    icon: 'success',
    title: title || 'Success',
    text: text || undefined,
    ...BASE_COLORS,
    confirmButtonText: 'OK',
    customClass: {
      popup: 'axis-swal-popup',
      confirmButton: 'axis-swal-confirm',
    },
  });
}

export function showError(message, title = 'Oops!') {
  return Swal.fire({
    icon: 'error',
    title,
    text: message || 'Something went wrong. Please try again.',
    ...BASE_COLORS,
    confirmButtonText: 'Got it',
    customClass: {
      popup: 'axis-swal-popup',
      confirmButton: 'axis-swal-confirm',
    },
  });
}

export function showWarning(message, title = 'Notice') {
  return Swal.fire({
    icon: 'warning',
    title,
    text: message,
    ...BASE_COLORS,
    confirmButtonText: 'OK',
    customClass: {
      popup: 'axis-swal-popup',
      confirmButton: 'axis-swal-confirm',
    },
  });
}

export async function confirmAction({
  title = 'Are you sure?',
  text = 'This action cannot be undone.',
  confirmText = 'Yes, continue',
  cancelText = 'Cancel',
  icon = 'warning',
} = {}) {
  const result = await Swal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    reverseButtons: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    ...BASE_COLORS,
    customClass: {
      popup: 'axis-swal-popup',
      confirmButton: 'axis-swal-confirm',
      cancelButton: 'axis-swal-cancel',
    },
  });
  return Boolean(result.isConfirmed);
}
