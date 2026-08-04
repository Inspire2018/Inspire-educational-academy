import { Request, Response } from 'express';
import { AdminService } from './admin.service';
import { ApiResponse } from '../../utils/ApiResponse';

const adminService = new AdminService();

export class AdminController {
  static async getAdmins(req: Request, res: Response) {
    try {
      const admins = await adminService.getAdmins();
      res.status(200).json(ApiResponse.success(admins, 'Admins retrieved successfully'));
    } catch (error: any) {
      res.status(500).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async createAdmin(req: Request, res: Response) {
    try {
      const result = await adminService.createAdmin(req.body);
      res.status(201).json(ApiResponse.success(result, 'Admin created successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async toggleStatus(req: any, res: Response) {
    try {
      const result = await adminService.toggleAdminStatus(req.params.id as string, req.user.id);
      res.status(200).json(ApiResponse.success(result, 'Admin status updated successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async resetPassword(req: any, res: Response) {
    try {
      const customPassword = req.body?.customPassword || req.body?.password;
      const result = await adminService.resetAdminPassword(req.params.id as string, req.user.id, customPassword);
      res.status(200).json(ApiResponse.success(result, 'Password reset successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async regenerateUsername(req: any, res: Response) {
    try {
      const result = await adminService.regenerateAdminUsername(req.params.id as string, req.user.id);
      res.status(200).json(ApiResponse.success(result, 'Username regenerated successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }

  static async deleteAdmin(req: any, res: Response) {
    try {
      await adminService.deleteAdmin(req.params.id as string, req.user.id);
      res.status(200).json(ApiResponse.success(null, 'Admin deleted successfully'));
    } catch (error: any) {
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }
}

export const adminController = AdminController;
