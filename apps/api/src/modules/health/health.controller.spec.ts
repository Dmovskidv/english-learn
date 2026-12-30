import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('returns ok status with timestamp and uptime', () => {
    const controller = new HealthController();
    const result = controller.check();

    expect(result.status).toBe('ok');
    expect(typeof result.uptime).toBe('number');
    expect(() => new Date(result.timestamp)).not.toThrow();
  });
});
