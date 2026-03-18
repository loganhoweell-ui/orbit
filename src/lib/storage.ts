import { Preferences } from '@capacitor/preferences'

export const storage = {
  async get(key: string): Promise<unknown> {
    const { value } = await Preferences.get({ key })
    if (value === null) return undefined
    try {
      return JSON.parse(value)
    } catch {
      return value
    }
  },

  async set(key: string, value: unknown): Promise<void> {
    await Preferences.set({ key, value: JSON.stringify(value) })
  },

  async delete(key: string): Promise<void> {
    await Preferences.remove({ key })
  },
}
