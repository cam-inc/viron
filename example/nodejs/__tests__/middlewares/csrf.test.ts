import { Request, Response } from 'express';
import { csrf } from '../../src/middlewares/csrf';

describe('middlewares/csrf', () => {
  const middleware = csrf({
    host: 'api.example.com',
    allowOrigins: ['https://app.example.com', 'https://*.example.org'],
    ignorePaths: ['/ping'],
  });

  const run = (origin: string): unknown => {
    const headers: Record<string, string> = {
      host: 'api.example.com',
      origin,
    };
    const req = {
      method: 'POST',
      path: '/test',
      headers,
      get: (name: string): string | undefined => headers[name.toLowerCase()],
    } as unknown as Request;
    const next = jest.fn();
    middleware(req, {} as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
    return next.mock.calls[0][0];
  };

  it('allowOriginsと一致するoriginを許可する', () => {
    expect(run('https://app.example.com')).toBeUndefined();
  });

  it('ワイルドカードに一致するoriginを許可する', () => {
    expect(run('https://sub.example.org')).toBeUndefined();
  });

  it('allowOriginsの「.」は任意の文字として扱わない', () => {
    expect(run('https://app-example.com')).toMatchObject({ statusCode: 403 });
  });

  it('ワイルドカード以外の「.」は任意の文字として扱わない', () => {
    expect(run('https://sub-example.org')).toMatchObject({ statusCode: 403 });
  });

  it('allowOriginsにないoriginは許可しない', () => {
    expect(run('https://other.example.net')).toMatchObject({
      statusCode: 403,
    });
  });
});
