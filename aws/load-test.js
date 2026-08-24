import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 20 }, // Ramp up to 20 concurrent users
    { duration: '15s', target: 20 }, // Sustain 20 concurrent users
    { duration: '5s', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% of requests must complete under 1 second
    http_req_failed: ['rate<0.01'],    // Error rate must be less than 1%
  },
};

export default function () {
  const url = 'http://13.233.229.32/';
  const res = http.get(url);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'contains html body': (r) => r.body && r.body.length > 0,
  });

  sleep(1);
}
