import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { ApiResponse } from '../../utils/ApiResponse';

const authService = new AuthService();

export class AuthController {
  
  static async login(req: Request, res: Response, next: NextFunction) {
    console.log('\n--- LOGIN REQUEST ---');
    try {
      const { username, password } = req.body;
      const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
      const userAgent = req.headers['user-agent'] || 'unknown';

      const tokens = await authService.login(username, password, ipAddress, userAgent);
      
      console.log('[DEBUG] Response Status: 200');
      res.status(200).json(ApiResponse.success(tokens, 'Login successful'));
    } catch (error: any) {
      console.log(`[DEBUG] Response Status: ${error.statusCode || 500}`);
      console.log(`[DEBUG] Exception Thrown: ${error.message}`);
      next(error);
    }
  }

  static async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;
      const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
      const userAgent = req.headers['user-agent'] || 'unknown';

      const tokens = await authService.refresh(refreshToken, ipAddress, userAgent);
      
      res.status(200).json(ApiResponse.success(tokens, 'Token refreshed successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const jti = (req as any).jti;
      const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
      const userAgent = req.headers['user-agent'] || 'unknown';

      if (user && jti) {
        await authService.logout(user.id, jti, ipAddress, userAgent);
      }
      
      res.status(200).json(ApiResponse.success(null, 'Logout successful'));
    } catch (error) {
      next(error);
    }
  }

  static async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?.id;
      const userProfile = await authService.getMe(userId);
      
      res.status(200).json(ApiResponse.success(userProfile, 'User profile retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async changeCredentials(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?.id;
      const { currentPassword, newUsername, newPassword } = req.body;
      const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
      const userAgent = req.headers['user-agent'] || 'unknown';

      const result = await authService.changeCredentials(userId, currentPassword, newUsername, newPassword, ipAddress, userAgent);
      
      res.status(200).json(ApiResponse.success(null, result.message));
    } catch (error) {
      next(error);
    }
  }
}
