import type { LearningTrack, TrackVideo } from '../../../types/domain';

export interface PlaylistProvider {
  fetchTrack(url: string): Promise<LearningTrack>;
}

// Preset Registry of mock courses
const MOCK_REGISTRY: Record<string, Omit<LearningTrack, 'importedAt'>> = {
  // Python Course
  'https://www.youtube.com/playlist?list=PLrS21S1jm43igE57WeK3F7zB-kL0F-rWy': {
    id: 'track-python-basic',
    title: 'Python Complete Basics Course',
    thumbnailUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=480&auto=format&fit=crop&q=80',
    totalVideos: 6,
    videos: [
      {
        id: 'py-01',
        title: '1. Python Intro & IDE Local Setup',
        url: 'https://www.youtube.com/watch?v=rfscVS0vtbw',
        status: 'Not Started',
        duration: '15:40',
        playlistContextUrl: 'https://www.youtube.com/watch?v=rfscVS0vtbw&list=PLrS21S1jm43igE57WeK3F7zB-kL0F-rWy'
      },
      {
        id: 'py-02',
        title: '2. Dynamic Variables & Basic Operators',
        url: 'https://www.youtube.com/watch?v=Z1Yd7upQsXY',
        status: 'Not Started',
        duration: '18:12',
        playlistContextUrl: 'https://www.youtube.com/watch?v=Z1Yd7upQsXY&list=PLrS21S1jm43igE57WeK3F7zB-kL0F-rWy'
      },
      {
        id: 'py-03',
        title: '3. Conditional If-Else Structures',
        url: 'https://www.youtube.com/watch?v=mkrqZ_Q4aV4',
        status: 'Not Started',
        duration: '22:05',
        playlistContextUrl: 'https://www.youtube.com/watch?v=mkrqZ_Q4aV4&list=PLrS21S1jm43igE57WeK3F7zB-kL0F-rWy'
      },
      {
        id: 'py-04',
        title: '4. Dynamic Lists & Iteration Loops',
        url: 'https://www.youtube.com/watch?v=9OS0o3wNyxu',
        status: 'Not Started',
        duration: '25:30',
        playlistContextUrl: 'https://www.youtube.com/watch?v=9OS0o3wNyxu&list=PLrS21S1jm43igE57WeK3F7zB-kL0F-rWy'
      },
      {
        id: 'py-05',
        title: '5. Functions, Parameter Scopes & Returns',
        url: 'https://www.youtube.com/watch?v=u-OmVr_fT4s',
        status: 'Not Started',
        duration: '21:15',
        playlistContextUrl: 'https://www.youtube.com/watch?v=u-OmVr_fT4s&list=PLrS21S1jm43igE57WeK3F7zB-kL0F-rWy'
      },
      {
        id: 'py-06',
        title: '6. Coding Project: Building a Command-line Calculator',
        url: 'https://www.youtube.com/watch?v=7p5bH_rZf_U',
        status: 'Not Started',
        duration: '34:40',
        playlistContextUrl: 'https://www.youtube.com/watch?v=7p5bH_rZf_U&list=PLrS21S1jm43igE57WeK3F7zB-kL0F-rWy'
      }
    ]
  },
  // DSA course
  'https://www.youtube.com/playlist?list=PLrS21S1jm43hEXW7aY-M0eEqHnQJg8QjF': {
    id: 'track-dsa-bootcamp',
    title: 'Data Structures & Algorithms Bootcamp',
    thumbnailUrl: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=480&auto=format&fit=crop&q=80',
    totalVideos: 6,
    videos: [
      {
        id: 'dsa-01',
        title: '1. Introduction to Big-O Notation & Complexity Analysis',
        url: 'https://www.youtube.com/watch?v=V6mKVRypAMg',
        status: 'Not Started',
        duration: '27:10',
        playlistContextUrl: 'https://www.youtube.com/watch?v=V6mKVRypAMg&list=PLrS21S1jm43hEXW7aY-M0eEqHnQJg8QjF'
      },
      {
        id: 'dsa-02',
        title: '2. Array Representations & Dynamic Resizing Arrays',
        url: 'https://www.youtube.com/watch?v=gT8v87eRyp0',
        status: 'Not Started',
        duration: '23:45',
        playlistContextUrl: 'https://www.youtube.com/watch?v=gT8v87eRyp0&list=PLrS21S1jm43hEXW7aY-M0eEqHnQJg8QjF'
      },
      {
        id: 'dsa-03',
        title: '3. Singly & Doubly Linked List Structures',
        url: 'https://www.youtube.com/watch?v=H5i1sZooLVE',
        status: 'Not Started',
        duration: '31:20',
        playlistContextUrl: 'https://www.youtube.com/watch?v=H5i1sZooLVE&list=PLrS21S1jm43hEXW7aY-M0eEqHnQJg8QjF'
      },
      {
        id: 'dsa-04',
        title: '4. Stack & Queue Lifo/Fifo Architectures',
        url: 'https://www.youtube.com/watch?v=A2_JiwTf1bU',
        status: 'Not Started',
        duration: '19:50',
        playlistContextUrl: 'https://www.youtube.com/watch?v=A2_JiwTf1bU&list=PLrS21S1jm43hEXW7aY-M0eEqHnQJg8QjF'
      },
      {
        id: 'dsa-05',
        title: '5. Binary Search Trees & Rekursive Traversals',
        url: 'https://www.youtube.com/watch?v=f5OD9KIkCIs',
        status: 'Not Started',
        duration: '36:15',
        playlistContextUrl: 'https://www.youtube.com/watch?v=f5OD9KIkCIs&list=PLrS21S1jm43hEXW7aY-M0eEqHnQJg8QjF'
      },
      {
        id: 'dsa-06',
        title: '6. Hash Tables & Resolving Memory Collisions',
        url: 'https://www.youtube.com/watch?v=h2d9b_nEzoA',
        status: 'Not Started',
        duration: '29:40',
        playlistContextUrl: 'https://www.youtube.com/watch?v=h2d9b_nEzoA&list=PLrS21S1jm43hEXW7aY-M0eEqHnQJg8QjF'
      }
    ]
  },
  // React / TS Course
  'https://www.youtube.com/playlist?list=PLrS21S1jm43gJ81y51vA-07fT8aFh1uL9': {
    id: 'track-react-typescript',
    title: 'Modern React & TypeScript Studio Masterclass',
    thumbnailUrl: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=480&auto=format&fit=crop&q=80',
    totalVideos: 5,
    videos: [
      {
        id: 'rt-01',
        title: '1. Bootcamp Orientation & Vite TS Starter Init',
        url: 'https://www.youtube.com/watch?v=F_o96O6N8_Y',
        status: 'Not Started',
        duration: '14:20',
        playlistContextUrl: 'https://www.youtube.com/watch?v=F_o96O6N8_Y&list=PLrS21S1jm43gJ81y51vA-07fT8aFh1uL9'
      },
      {
        id: 'rt-02',
        title: '2. Typed Component Props, Children & Unions',
        url: 'https://www.youtube.com/watch?v=kYJjZ3gLo_c',
        status: 'Not Started',
        duration: '22:15',
        playlistContextUrl: 'https://www.youtube.com/watch?v=kYJjZ3gLo_c&list=PLrS21S1jm43gJ81y51vA-07fT8aFh1uL9'
      },
      {
        id: 'rt-03',
        title: '3. Dynamic State Types & Input Handler Events',
        url: 'https://www.youtube.com/watch?v=zR2H6P9dJsc',
        status: 'Not Started',
        duration: '26:50',
        playlistContextUrl: 'https://www.youtube.com/watch?v=zR2H6P9dJsc&list=PLrS21S1jm43gJ81y51vA-07fT8aFh1uL9'
      },
      {
        id: 'rt-04',
        title: '4. React Context Provider Typing & Hooks Reducers',
        url: 'https://www.youtube.com/watch?v=t1rPOy0I4oM',
        status: 'Not Started',
        duration: '31:40',
        playlistContextUrl: 'https://www.youtube.com/watch?v=t1rPOy0I4oM&list=PLrS21S1jm43gJ81y51vA-07fT8aFh1uL9'
      },
      {
        id: 'rt-05',
        title: '5. Production Builds & React Compiler Orientation',
        url: 'https://www.youtube.com/watch?v=fH85d7_k1L0',
        status: 'Not Started',
        duration: '18:50',
        playlistContextUrl: 'https://www.youtube.com/watch?v=fH85d7_k1L0&list=PLrS21S1jm43gJ81y51vA-07fT8aFh1uL9'
      }
    ]
  }
};

export class MockPlaylistProvider implements PlaylistProvider {
  async fetchTrack(url: string): Promise<LearningTrack> {
    // Normalizing url input to find match
    const trimmed = url.trim();
    const match = MOCK_REGISTRY[trimmed];

    if (!match) {
      throw new Error(
        `Unable to import: This URL is unrecognized or empty. In local development sandbox, please use a recognized playlist URL like:
- https://www.youtube.com/playlist?list=PLrS21S1jm43igE57WeK3F7zB-kL0F-rWy (Python basics)
- https://www.youtube.com/playlist?list=PLrS21S1jm43hEXW7aY-M0eEqHnQJg8QjF (DSA Course)
- https://www.youtube.com/playlist?list=PLrS21S1jm43gJ81y51vA-07fT8aFh1uL9 (React & TS Masterclass)`
      );
    }

    // Creating unique track instances
    const uniqId = `${match.id}_${Date.now()}`;
    return {
      ...match,
      id: uniqId,
      importedAt: new Date().toISOString(),
      videos: match.videos.map(video => ({
        ...video,
        // Rewriting playlistContextUrl to match the relative unique track
        status: 'Not Started'
      }))
    };
  }
}

export const getPlaylistProvider = (): PlaylistProvider => {
  // Returns MockPlaylistProvider for Sandbox
  return new MockPlaylistProvider();
};
