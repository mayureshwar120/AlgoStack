import { storageService } from '../../../services/storageService';
import type { 
  LearningTrack, 
  StudyStatistics, 
  AchievementConfig, 
  LearningAchievement 
} from '../../../types/domain';

const TRACKS_KEY = 'recallhub_learning_tracks';
const STATS_KEY = 'recallhub_learning_statistics';
const ACHIEVEMENTS_KEY = 'recallhub_learning_achievements';

export const ACHIEVEMENTS_CONFIG: AchievementConfig[] = [
  {
    id: 'first-track',
    title: 'First Playlist Imported',
    description: 'Import your first coding tutorial track.',
    requirementType: 'tracksCount',
    threshold: 1
  },
  {
    id: 'five-videos',
    title: '5 Videos Completed',
    description: 'Mark 5 videos of any tracks as completed.',
    requirementType: 'completedVideosCount',
    threshold: 5
  },
  {
    id: 'twentyfive-videos',
    title: '25 Videos Completed',
    description: 'Dive deep and complete 25 tutorial videos.',
    requirementType: 'completedVideosCount',
    threshold: 25
  },
  {
    id: 'first-finished',
    title: 'First Playlist Finished',
    description: 'Complete 100% of all videos in any learning track.',
    requirementType: 'finishedTracksCount',
    threshold: 1
  },
  {
    id: 'ten-hours-study',
    title: '10 Hours of Focus',
    description: 'Unlock this by achieving 10 total cumulative learning hours.',
    requirementType: 'totalStudyHours',
    threshold: 10
  }
];

export const learningService = {
  // --- TRACK OPERATIONS ---
  getTracks(): LearningTrack[] {
    return storageService.getItem<LearningTrack[]>(TRACKS_KEY, []);
  },

  saveTracks(tracks: LearningTrack[]): void {
    storageService.setItem(TRACKS_KEY, tracks);
  },

  getTrackById(trackId: string): LearningTrack | null {
    const tracks = this.getTracks();
    return tracks.find((track) => track.id === trackId) || null;
  },

  deleteTrack(trackId: string): LearningTrack[] {
    const tracks = this.getTracks();
    const next = tracks.filter((track) => track.id !== trackId);
    this.saveTracks(next);
    this.checkAndUnlockAchievements(); // Recalculate achievement rules on track removal
    return next;
  },

  importTrack(track: LearningTrack): LearningTrack[] {
    const tracks = this.getTracks();
    const next = [track, ...tracks];
    this.saveTracks(next);
    this.checkAndUnlockAchievements();
    return next;
  },

  updateVideoStatus(
    trackId: string,
    videoId: string,
    status: 'Not Started' | 'In Progress' | 'Completed'
  ): LearningTrack | null {
    const tracks = this.getTracks();
    const trackIndex = tracks.findIndex(t => t.id === trackId);
    if (trackIndex === -1) return null;

    const track = tracks[trackIndex];
    const videoIndex = track.videos.findIndex(v => v.id === videoId);
    if (videoIndex === -1) return null;

    // Update status
    track.videos[videoIndex].status = status;
    
    // Save last watched video
    track.lastVideoId = videoId;

    tracks[trackIndex] = track;
    this.saveTracks(tracks);
    
    // Trigger achievement evaluations
    this.checkAndUnlockAchievements();
    
    return track;
  },

  updateTrackNotes(trackId: string, notes: string): LearningTrack | null {
    const tracks = this.getTracks();
    const trackIndex = tracks.findIndex(t => t.id === trackId);
    if (trackIndex === -1) return null;

    tracks[trackIndex].notes = notes;
    this.saveTracks(tracks);

    return tracks[trackIndex];
  },

  setLastVideoId(trackId: string, videoId: string): void {
    const tracks = this.getTracks();
    const idx = tracks.findIndex(t => t.id === trackId);
    if (idx !== -1) {
      tracks[idx].lastVideoId = videoId;
      this.saveTracks(tracks);
    }
  },

  // --- FOCUS TIMER & STATISTICS ---
  getStudyStatistics(): StudyStatistics {
    const todayStr = new Date().toISOString().split('T')[0];
    const defaultStats: StudyStatistics = {
      todaySeconds: 0,
      weeklySeconds: 0,
      totalHours: 0,
      lastUpdatedDate: todayStr
    };

    const stats = storageService.getItem<StudyStatistics>(STATS_KEY, defaultStats);

    // Detect new day
    if (stats.lastUpdatedDate !== todayStr) {
      stats.todaySeconds = 0;
      
      // Let's reset weekly timer if it's a new week (specifically Sunday/Monday boundary or 7 days)
      const prevDate = new Date(stats.lastUpdatedDate);
      const currDate = new Date(todayStr);
      const diffTime = Math.abs(currDate.getTime() - prevDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays >= 7 || currDate.getDay() === 1) { // 1 = Monday
        stats.weeklySeconds = 0;
      }
      
      stats.lastUpdatedDate = todayStr;
      this.saveStudyStatistics(stats);
    }

    return stats;
  },

  saveStudyStatistics(stats: StudyStatistics): void {
    storageService.setItem(STATS_KEY, stats);
  },

  addStudyTime(seconds: number): StudyStatistics {
    const stats = this.getStudyStatistics();
    
    stats.todaySeconds += seconds;
    stats.weeklySeconds += seconds;
    
    // Increment total hours
    const prevTotalHours = stats.totalHours;
    const totalAdditionalHours = seconds / 3600;
    stats.totalHours = parseFloat((prevTotalHours + totalAdditionalHours).toFixed(2));
    
    stats.lastUpdatedDate = new Date().toISOString().split('T')[0];
    this.saveStudyStatistics(stats);

    // Achievements check
    this.checkAndUnlockAchievements();

    return stats;
  },

  // --- ACHIEVEMENT ENGINE ---
  getUnlockedAchievements(): LearningAchievement[] {
    return storageService.getItem<LearningAchievement[]>(ACHIEVEMENTS_KEY, []);
  },

  saveUnlockedAchievements(achievements: LearningAchievement[]): void {
    storageService.setItem(ACHIEVEMENTS_KEY, achievements);
  },

  checkAndUnlockAchievements(): LearningAchievement[] {
    const tracks = this.getTracks();
    const stats = this.getStudyStatistics();
    const unlocked = this.getUnlockedAchievements();
    const unlockedIds = new Set(unlocked.map(a => a.id));

    // Stats calculations
    const tracksCount = tracks.length;
    
    let completedVideosCount = 0;
    let finishedTracksCount = 0;

    tracks.forEach(track => {
      const completed = track.videos.filter(v => v.status === 'Completed').length;
      completedVideosCount += completed;
      if (completed === track.videos.length && track.videos.length > 0) {
        finishedTracksCount++;
      }
    });

    const totalStudyHours = stats.totalHours;

    let updated = false;

    ACHIEVEMENTS_CONFIG.forEach(config => {
      if (unlockedIds.has(config.id)) return;

      let meetsRequirement = false;
      switch (config.requirementType) {
        case 'tracksCount':
          meetsRequirement = tracksCount >= config.threshold;
          break;
        case 'completedVideosCount':
          meetsRequirement = completedVideosCount >= config.threshold;
          break;
        case 'finishedTracksCount':
          meetsRequirement = finishedTracksCount >= config.threshold;
          break;
        case 'totalStudyHours':
          meetsRequirement = totalStudyHours >= config.threshold;
          break;
      }

      if (meetsRequirement) {
        unlocked.push({
          id: config.id,
          unlockedAt: new Date().toISOString()
        });
        unlockedIds.add(config.id);
        updated = true;
      }
    });

    if (updated) {
      this.saveUnlockedAchievements(unlocked);
    }

    return unlocked;
  }
};
