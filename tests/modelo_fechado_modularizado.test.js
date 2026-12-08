import http from 'k6/http';
import { sleep, check } from 'k6';
import { Trend, Counter, Rate, Gauge } from 'k6/metrics';
import cadastrarProduto from '../helpers/requests/cadastrarProduto.js';
import cadastrarUsuario from '../helpers/requests/cadastrarUsuario.js';
import realizarLogin from '../helpers/requests/realizarLogin.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

const postProductsDuration = new Trend('post_products_duration', true);
const postProductsReqs = new Counter('post_products_reqs');
const postProductsFailed = new Rate('post_products_failed');
const postProductsLastBodyLength = new Gauge('post_products_last_body_length');

const getUsersMeDuration = new Trend('get_users_me_duration', true);
const getUsersMeReqs = new Counter('get_users_me_reqs');
const getUsersMeFailed = new Rate('get_users_me_failed');
const getUsersMeLastBodyLength = new Gauge('get_users_me_last_body_length');

export const options = {
  scenarios: {
    ramp_vus: {
      executor: 'ramping-vus',
      stages: [
        { duration: '5s', target: 10 },
        { duration: '10s', target: 10 },
        { duration: '20s', target: 15 },
        { duration: '10s', target: 5 },
        { duration: '5s', target: 0 }
      ],
    },
  },
};

export function setup() {
  const resLogin = realizarLogin('admin@ecommerce.local', '123456');

  return resLogin.json('token');
}

export default function (data) {
  const resCadastro = cadastrarUsuario();
  check(resCadastro, {
    'POST /auth/register - O status deve ser 201': (r) => r.status === 201,
  });

  const resProducts = cadastrarProduto(data);
  const produtoCriado = check(resProducts, {
    'POST /products - O status deve ser 201': (r) => r.status === 201,
  });
  sleep(0.5);
  postProductsDuration.add(resProducts.timings.duration);
  postProductsReqs.add(1);
  postProductsFailed.add(!produtoCriado);
  postProductsLastBodyLength.add((resProducts.body || '').length);

  const resUsers = http.get(`${BASE_URL}/users/me`, {
    headers: {
      Authorization: `Bearer ${data}`,
    },
  });
  const perfilConsultado = check(resUsers, {
    'GET /users/me - O status deve ser 200': (r) => r.status === 200,
  });
  sleep(0.5);
  getUsersMeDuration.add(resUsers.timings.duration);
  getUsersMeReqs.add(1);
  getUsersMeFailed.add(!perfilConsultado);
  getUsersMeLastBodyLength.add((resUsers.body || '').length);
}
