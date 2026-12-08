import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  scenarios: {
    const_arrival_rate: {
      executor: 'constant-arrival-rate',
      duration: '30s',
      rate: 15,
      timeUnit: '1s',
      preAllocatedVUs: 5,
      maxVUs: 10,
    },
    ramping_arrival: {
      executor: 'ramping-arrival-rate',
      startRate: 5,
      timeUnit: '1s',
      preAllocatedVUs: 15,
      maxVUs: 20,
      stages: [
        { target: 10, duration: '5s' },
        { target: 10, duration: '10s' },
        { target: 15, duration: '10s' },
        { target: 1, duration: '5s' },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['avg<=200', 'p(95)<=250'],
    http_req_failed: ['rate<=0.01'],
    http_reqs: ['count>=750'],
    vus_max: ['value<=30']
  },
};

export default function () {
  const res = http.get(`${BASE_URL}/products`);

  check(res, {
    'GET /products - O status deve ser 200': (r) => r.status === 200,
  });
}
