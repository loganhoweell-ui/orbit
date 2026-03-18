import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

export interface BackupData {
  version: number
  exportedAt: string
  profile: unknown
  equipment: unknown
  plans: unknown
  workoutLog: unknown
  customExercises: unknown
  bodyWeightLog?: unknown
  nutritionLog?: unknown
}

export async function exportBackup(data: BackupData): Promise<void> {
  const dateStr = new Date().toISOString().slice(0, 10)
  const filename = `orbit-backup-${dateStr}.json`
  const json = JSON.stringify(data, null, 2)

  await Filesystem.writeFile({
    path: filename,
    data: json,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  })

  const { uri } = await Filesystem.getUri({
    path: filename,
    directory: Directory.Cache,
  })

  await Share.share({
    title: 'Orbit Backup',
    text: 'My workout data backup — save this somewhere safe.',
    url: uri,
    dialogTitle: 'Save or share backup',
  })
}
