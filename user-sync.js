document.addEventListener('DOMContentLoaded', () => {
  const isLoginPage = window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/');
  const userJson = localStorage.getItem('studytime_user');
  
  if (!userJson) {
    if (!isLoginPage) {
      window.location.href = 'index.html';
    }
    return;
  }

  const user = JSON.parse(userJson);

  // If we are on the login page but already logged in, redirect to dashboard
  if (isLoginPage) {
    window.location.href = 'studytime-dashboard.html';
    return;
  }

  // Update elements in the DOM if they exist
  
  // Dashboard greeting
  const greetingName = document.getElementById('user-greeting-name');
  if (greetingName) {
    const firstName = user.name.split(' ')[0];
    greetingName.textContent = firstName;
  }

  // Profile display info
  const profileName = document.getElementById('display-name');
  if (profileName) profileName.textContent = user.name;
  
  const profileEmail = document.getElementById('display-email');
  if (profileEmail) profileEmail.textContent = user.email;

  const profileDni = document.getElementById('display-dni');
  if (profileDni) profileDni.textContent = user.dni || 'No especificado';
  
  const profileSede = document.getElementById('display-sede');
  if (profileSede) profileSede.textContent = user.sede || 'No especificada';
  
  const profilePrograma = document.getElementById('display-programa');
  if (profilePrograma) profilePrograma.textContent = user.programa || 'No especificado';

  // Avatar photos
  const avatars = document.querySelectorAll('.avatar, .avatar-sync');
  avatars.forEach(avatar => {
    if (user.photo) {
      avatar.style.backgroundImage = `url(${user.photo})`;
      avatar.style.backgroundSize = 'cover';
      avatar.style.backgroundPosition = 'center';
      avatar.innerHTML = '';
    }
  });
});

// ─── Cross-tab synchronization ───────────────────────────────────────────────
// The 'storage' event fires ONLY in tabs OTHER than the one that wrote the key.
// When StudyTimeDB.dispatch() writes 'studytime_sync_signal', all other open
// tabs receive this event and re-render their content via 'studytime:refresh'.
window.addEventListener('storage', (e) => {
  if (e.key === 'studytime_sync_signal') {
    document.dispatchEvent(new CustomEvent('studytime:refresh', {
      detail: e.newValue ? JSON.parse(e.newValue) : {}
    }));
  }
});

