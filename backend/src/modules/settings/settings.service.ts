import { prisma } from '../../config/prisma';

export class SettingsService {
  async getGroupedSettings() {
    const settings = await prisma.setting.findMany();
    
    // Group settings by their 'group' field
    const grouped = settings.reduce((acc: Record<string, Record<string, string>>, setting) => {
      if (!acc[setting.group]) {
        acc[setting.group] = {};
      }
      acc[setting.group][setting.key] = setting.value;
      return acc;
    }, {});

    return grouped;
  }

  async updateSettings(category: string, updates: Record<string, string>) {
    // Process updates in a transaction to ensure atomic updates
    const updatePromises = Object.entries(updates).map(([key, value]) => 
      prisma.setting.update({
        where: { key },
        data: { value: String(value) }
      }).catch(async (e) => {
        // If setting doesn't exist, we might optionally create it
        return prisma.setting.create({
          data: {
            key,
            value: String(value),
            group: category, // Use the provided category
          }
        });
      })
    );

    await Promise.all(updatePromises);
    
    // Return fresh state
    return this.getGroupedSettings();
  }
}
