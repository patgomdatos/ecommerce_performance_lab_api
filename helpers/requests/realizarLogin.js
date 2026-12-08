import http from 'k6/http';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

function realizarLogin(email, senha) {
  return http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify({
       email: email,
      password: senha,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );
}

export default realizarLogin;
