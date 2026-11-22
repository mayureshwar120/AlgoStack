import { useState, useEffect, useCallback } from 'react';
import { learningService } from '../services/learningService';
import { getPlaylistProvider } from '../providers/playlistProvider';
import type { LearningTrack, StudyStatistics, LearningAchievement } from '../../../types/domain';

export function useLearningEngine() {
  const [tracks, setTracks] = useState<LearningTrack[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [stats, setStats] = useState<StudyStatistics | null>(null);
  const [unlockedAchievements, setUnlockedAchievements] = useState<LearningAchievement[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Synchronize state from LocalStorage on mount
  const refreshAll = useCallback(() => {
    const allTracks = learningService.getTracks();
    const currentStats = learningService.getStudyStatistics();
    const achievements = learningService.getUnlockedAchievements();
    
    setTracks(allTracks);
    setStats(currentStats);
    setUnlockedAchievements(achievements);
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const importTrack = async (url: string) => {
    setLoading(true);
    setError(null);
    try {
      const provider = getPlaylistProvider();
      const newTrack = await provider.fetchTrack(url);
      
      const updatedTracks = learningService.importTrack(newTrack);
      setTracks(updatedTracks);
      
      // Auto select the newly imported track
      setSelectedTrackId(newTrack.id);
      
      // Refresh achievements
      const achievements = learningService.getUnlockedAchievements();
      setUnlockedAchievements(achievements);
    } catch (err: any) {
      setError(err?.message || 'Failed to import playlist.');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteTrack = (trackId: string) => {
    const updatedTracks = learningService.deleteTrack(trackId);
    setTracks(updatedTracks);
    if (selectedTrackId === trackId) {
      setSelectedTrackId(null);
    }
    // Refresh achievements
    const achievements = learningService.getUnlockedAchievements();
    setUnlockedAchievements(achievements);
  };

  const updateVideoStatus = (
    trackId: string,
    videoId: string,
    status: 'Not Started' | 'In Progress' | 'Completed'
  ) => {
    const updatedTrack = learningService.updateVideoStatus(trackId, videoId, status);
    if (updatedTrack) {
      refreshAll();
    }
  };

  const addStudySeconds = (seconds: number) => {
    const updatedStats = learningService.addStudyTime(seconds);
    setStats(updatedStats);
    
    // Refresh achievements
    const achievements = learningService.getUnlockedAchievements();
    setUnlockedAchievements(achievements);
  };

  const updateTrackNotes = (trackId: string, notes: string) => {
    const updatedTrack = learningService.updateTrackNotes(trackId, notes);
    if (updatedTrack) {
      refreshAll();
    }
  };

  const selectedTrack = tracks.find(t => t.id === selectedTrackId) || null;

  return {
    tracks,
    selectedTrackId,
    selectedTrack,
    stats,
    unlockedAchievements,
    loading,
    error,
    setError,
    setSelectedTrackId,
    importTrack,
    deleteTrack,
    updateVideoStatus,
    updateTrackNotes,
    addStudySeconds,
    refreshTracks: refreshAll
  };
}
