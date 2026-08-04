import { Request, Response } from 'express';
import { SettingsService } from './settings.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { SettingsSchemas } from './settings.schema';

const settingsService = new SettingsService();

export class SettingsController {
  async getSettings(req: Request, res: Response) {
    try {
      const settings = await settingsService.getGroupedSettings();
      res.status(200).json(ApiResponse.success(settings, 'Settings retrieved successfully'));
    } catch (error: any) {
      res.status(500).json(ApiResponse.error('ERROR', error.message));
    }
  }

  async updateSettings(req: Request, res: Response) {
    try {
      const category = req.params.category as string;
      const updates = req.body;

      if (!category) {
        return res.status(400).json(ApiResponse.error('ERROR', 'Category parameter is required'));
      }

      const schema = SettingsSchemas[category];
      if (!schema) {
        return res.status(400).json(ApiResponse.error('ERROR', `Unknown settings category: ${category}`));
      }

      // Validate the updates
      const validatedUpdates = schema.parse(updates);

      // We need to pass the category so the service knows what group to assign
      const updatedSettings = await settingsService.updateSettings(category, validatedUpdates as Record<string, string>);
      res.status(200).json(ApiResponse.success(updatedSettings, 'Settings updated successfully'));
    } catch (error: any) {
      if (error.errors) {
        // Zod error
        return res.status(400).json(ApiResponse.error('ERROR', error.errors.map((e: any) => e.message).join(', ')));
      }
      res.status(400).json(ApiResponse.error('ERROR', error.message));
    }
  }
}
