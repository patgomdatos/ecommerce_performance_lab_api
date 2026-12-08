import http from 'k6/http';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

const produtos = new SharedArray('produtos', () =>
  JSON.parse(open('../../fixtures/massaDeDados.json'))
);

function cadastrarProduto(token) {
  const produto = produtos[Math.floor(Math.random() * produtos.length)];
  const nome = `${produto.name}_${exec.vu.idInTest}_${exec.vu.iterationInInstance}_${Date.now()}`;

  return http.post(
    `${BASE_URL}/products`,
    JSON.stringify({ ...produto, name: nome }),
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    }
  );
}

export default cadastrarProduto;
