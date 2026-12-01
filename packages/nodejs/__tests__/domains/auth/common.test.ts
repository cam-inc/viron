import {
  createFirstAdminUser,
  createViewer,
  createAdminUser,
  formatTokenSetToSsoTokens,
  formatCredentialsToSsoTokens,
} from '../../../src/domains/auth/common';
import { ADMIN_ROLE, AUTH_TYPE } from '../../../src/constants';
import { Auth } from 'googleapis';
import sinon from 'sinon';
import { TokenSet } from 'openid-client';

import * as domainsAdminUser from '../../../src/domains/adminuser';
import * as domainsAdminUserSsoToken from '../../../src/domains/adminuserssotoken';
import * as domainsAdminRole from '../../../src/domains/adminrole';

const mockCreateOneWithCredentialAdminUser = sinon.stub(
  domainsAdminUser,
  'createOneWithCredential'
);
const mockCount = sinon.stub(domainsAdminUser, 'count');
const mockFindOldest = sinon.stub(domainsAdminUser, 'findOldest');
const mockRemoveOneById = sinon.stub(domainsAdminUser, 'removeOneById');
const mockCreateOneSsoToken = sinon.stub(domainsAdminUserSsoToken, 'createOne');
const mockAddRoleForUser = sinon.stub(domainsAdminRole, 'addRoleForUser');

describe('Auth Common Functions', () => {
  beforeEach(() => {
    sinon.reset();
  });

  describe('createFirstAdminUser', () => {
    it('should create the first admin user if none exists', async () => {
      mockCount.resolves(0);
      mockCreateOneWithCredentialAdminUser.resolves({
        id: '1',
        email: 'admin@example.com',
      } as domainsAdminUser.AdminUserWithCredential);
      mockFindOldest.resolves({
        id: '1',
        email: 'admin@example.com',
      } as domainsAdminUser.AdminUser);
      mockCreateOneSsoToken.resolves(
        {} as domainsAdminUserSsoToken.AdminUserSsoToken
      );
      mockAddRoleForUser.resolves(true);

      const adminUserPayload: domainsAdminUser.AdminUserCreatePayload = {
        email: 'admin@example.com',
        password: 'password',
      };
      const adminUserSsoTokenPayload: domainsAdminUserSsoToken.AdminUserSsoTokenCreatePayload =
        {
          idToken: 'token',
          authType: AUTH_TYPE.OIDC,
          userId: '1',
          provider: 'provider',
          clientId: 'clientId',
          accessToken: 'accessToken',
          expiryDate: 1234567890,
          refreshToken: 'refreshToken',
          tokenType: 'tokenType',
        };

      const result = await createFirstAdminUser(
        AUTH_TYPE.OIDC,
        adminUserPayload,
        adminUserSsoTokenPayload
      );

      expect(result).toEqual({ id: '1', email: 'admin@example.com' });
      expect(mockCount.called).toBe(true);
      expect(
        mockCreateOneWithCredentialAdminUser.calledWith(adminUserPayload)
      ).toBe(true);
      //   expect(mockCreateOneSsoToken.calledWith(adminUserPayload)).toBe(true);
      expect(mockRemoveOneById.called).toBe(false);
      expect(mockAddRoleForUser.calledWith('1', ADMIN_ROLE.SUPER)).toBe(true);
    });

    it('should not create the first admin user if one already exists', async () => {
      mockCount.resolves(1);

      const adminUserPayload: domainsAdminUser.AdminUserCreatePayload = {
        email: 'admin@example.com',
        password: 'password',
      };
      const adminUserSsoTokenPayload: domainsAdminUserSsoToken.AdminUserSsoTokenCreatePayload =
        {
          idToken: 'token',
          authType: AUTH_TYPE.OIDC,
          userId: '1',
          provider: 'provider',
          clientId: 'clientId',
          accessToken: 'accessToken',
          expiryDate: 1234567890,
          refreshToken: 'refreshToken',
          tokenType: 'tokenType',
        };

      const result = await createFirstAdminUser(
        AUTH_TYPE.OIDC,
        adminUserPayload,
        adminUserSsoTokenPayload
      );

      expect(result).toBeNull();
      expect(mockCount.called).toBe(true);
      expect(mockCreateOneWithCredentialAdminUser.called).toBe(false);
      expect(mockCreateOneSsoToken.called).toBe(false);
      expect(mockAddRoleForUser.called).toBe(false);
    });
  });

  describe('createFirstAdminUser when another user was created first', () => {
    it('should remove the created user and return null', async () => {
      mockCount.resolves(0);
      mockCreateOneWithCredentialAdminUser.resolves({
        id: '2',
        email: 'admin2@example.com',
      } as domainsAdminUser.AdminUserWithCredential);
      mockFindOldest.resolves({
        id: '1',
        email: 'admin1@example.com',
      } as domainsAdminUser.AdminUser);
      mockRemoveOneById.resolves();

      const adminUserSsoTokenPayload: domainsAdminUserSsoToken.AdminUserSsoTokenCreatePayload =
        {
          idToken: 'token',
          authType: AUTH_TYPE.OIDC,
          userId: '',
          provider: 'provider',
          clientId: 'clientId',
          accessToken: 'accessToken',
          expiryDate: 1234567890,
          refreshToken: 'refreshToken',
          tokenType: 'tokenType',
        };

      const result = await createFirstAdminUser(
        AUTH_TYPE.OIDC,
        { email: 'admin2@example.com' },
        adminUserSsoTokenPayload
      );

      expect(result).toBeNull();
      expect(mockRemoveOneById.calledOnceWith('2')).toBe(true);
      expect(mockCreateOneSsoToken.called).toBe(false);
      expect(mockAddRoleForUser.called).toBe(false);
    });
  });

  describe('createFirstAdminUser called concurrently', () => {
    it('should create only one admin user', async () => {
      let numberOfUsers = 0;
      mockCount.callsFake(async () => numberOfUsers);
      mockCreateOneWithCredentialAdminUser.callsFake(async (payload) => {
        numberOfUsers++;
        return {
          id: `${numberOfUsers}`,
          email: payload.email,
        } as domainsAdminUser.AdminUserWithCredential;
      });
      mockFindOldest.resolves({
        id: '1',
        email: 'admin1@example.com',
      } as domainsAdminUser.AdminUser);
      mockAddRoleForUser.resolves(true);

      const results = await Promise.all([
        createFirstAdminUser(AUTH_TYPE.EMAIL, {
          email: 'admin1@example.com',
          password: 'password',
        }),
        createFirstAdminUser(AUTH_TYPE.EMAIL, {
          email: 'admin2@example.com',
          password: 'password',
        }),
      ]);

      expect(results[0]).toEqual({ id: '1', email: 'admin1@example.com' });
      expect(results[1]).toBeNull();
      expect(mockCreateOneWithCredentialAdminUser.calledOnce).toBe(true);
      expect(mockAddRoleForUser.calledOnceWith('1', ADMIN_ROLE.SUPER)).toBe(
        true
      );
    });
  });

  describe('createViewer', () => {
    it('should create a viewer admin user', async () => {
      mockCreateOneWithCredentialAdminUser.resolves({
        id: '2',
        email: 'viewer@example.com',
      } as domainsAdminUser.AdminUserWithCredential);
      mockCreateOneSsoToken.resolves(
        {} as domainsAdminUserSsoToken.AdminUserSsoToken
      );
      mockAddRoleForUser.resolves(true);

      const adminUserPayload: domainsAdminUser.AdminUserCreatePayload = {
        email: 'viewer@example.com',
        password: 'password',
      };
      const adminUserSsoTokenPayload: domainsAdminUserSsoToken.AdminUserSsoTokenCreatePayload =
        {
          idToken: 'token',
          authType: AUTH_TYPE.OIDC,
          userId: '2',
          provider: 'provider',
          clientId: 'clientId',
          accessToken: 'accessToken',
          expiryDate: 1234567890,
          refreshToken: 'refreshToken',
          tokenType: 'tokenType',
        };

      const result = await createViewer(
        AUTH_TYPE.OIDC,
        adminUserPayload,
        adminUserSsoTokenPayload
      );

      expect(result).toEqual({ id: '2', email: 'viewer@example.com' });
      expect(
        mockCreateOneWithCredentialAdminUser.calledWith(adminUserPayload)
      ).toBe(true);
      //   expect(mockCreateOneSsoToken.calledWith({ token: 'token', userId: '2' })).toBe(true);
      expect(mockAddRoleForUser.calledWith('2', ADMIN_ROLE.VIEWER)).toBe(true);
    });
  });

  describe('createAdminUser', () => {
    it('should create an admin user with the specified role', async () => {
      mockCreateOneWithCredentialAdminUser.resolves({
        id: '3',
        email: 'admin@example.com',
      } as domainsAdminUser.AdminUserWithCredential);
      mockCreateOneSsoToken.resolves(
        {} as domainsAdminUserSsoToken.AdminUserSsoToken
      );
      mockAddRoleForUser.resolves(true);

      const adminUserPayload: domainsAdminUser.AdminUserCreatePayload = {
        email: 'admin@example.com',
        password: 'password',
      };
      const adminUserSsoTokenPayload: domainsAdminUserSsoToken.AdminUserSsoTokenCreatePayload =
        {
          idToken: 'token',
          authType: AUTH_TYPE.OIDC,
          userId: '3',
          provider: 'provider',
          clientId: 'clientId',
          accessToken: 'accessToken',
          expiryDate: 1234567890,
          refreshToken: 'refreshToken',
          tokenType: 'tokenType',
        };

      const result = await createAdminUser(
        AUTH_TYPE.OIDC,
        adminUserPayload,
        ADMIN_ROLE.SUPER,
        adminUserSsoTokenPayload
      );

      expect(result).toEqual({ id: '3', email: 'admin@example.com' });
      expect(
        mockCreateOneWithCredentialAdminUser.calledWith(adminUserPayload)
      ).toBe(true);
      //   expect(mockCreateOneSsoToken.calledWith({ token: 'token', userId: '3' })).toBe(true);
      expect(mockAddRoleForUser.calledWith('3', ADMIN_ROLE.SUPER)).toBe(true);
    });
  });

  describe('formatTokenSetToSsoTokens', () => {
    it('should format TokenSet to SsoTokens', () => {
      const tokenSet = {
        access_token: 'access_token',
        expires_at: 1234567890,
        id_token: 'id_token',
        refresh_token: 'refresh_token',
        token_type: 'token_type',
      } as TokenSet;

      const result = formatTokenSetToSsoTokens(tokenSet);

      expect(result).toEqual({
        accessToken: 'access_token',
        expiryDate: 1234567890,
        idToken: 'id_token',
        refreshToken: 'refresh_token',
        tokenType: 'token_type',
      });
    });
    it('should handle missing properties', () => {
      const tokenSet = {} as TokenSet;
      const result = formatTokenSetToSsoTokens(tokenSet);
      expect(result).toEqual({
        accessToken: '',
        expiryDate: 0,
        idToken: '',
        refreshToken: null,
        tokenType: '',
      });
    });
  });

  describe('formatCredentialsToSsoTokens', () => {
    it('should format Credentials to SsoTokens', () => {
      const credentials: Auth.Credentials = {
        access_token: 'access_token',
        expiry_date: 1234567890,
        id_token: 'id_token',
        refresh_token: 'refresh_token',
        token_type: 'token_type',
      };

      const result = formatCredentialsToSsoTokens(credentials);

      expect(result).toEqual({
        accessToken: 'access_token',
        expiryDate: 1234567890,
        idToken: 'id_token',
        refreshToken: 'refresh_token',
        tokenType: 'token_type',
      });
    });
    it('should handle missing properties', () => {
      const credentials: Auth.Credentials = {};
      const result = formatCredentialsToSsoTokens(credentials);
      expect(result).toEqual({
        accessToken: '',
        expiryDate: 0,
        idToken: '',
        refreshToken: null,
        tokenType: '',
      });
    });
  });
});
