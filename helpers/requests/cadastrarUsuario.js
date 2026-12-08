import http from 'k6/http';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

function cadastrarUsuario() {
  const identificador = `${Date.now()}-${exec.vu.idInTest}-${exec.vu.iterationInInstance}`;
  const usuario = {
    name: `Cliente K6 ${identificador}`,
    email: `k6-${identificador}@example.local`,
    password: `K6!${identificador}`,
  };

  return http.post(
    `${BASE_URL}/auth/register`,
    JSON.stringify(usuario),
    {
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );
}

export default cadastrarUsuario;
