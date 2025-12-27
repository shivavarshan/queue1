import { useState, useEffect } from 'react';
import { useSocket } from '../../hooks/useSocket';
import axiosInstance from '../../api/axiosInstance';

const AdminStats = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Socket handler for live stats updates
  const handleStatsUpdate = (data) => {
    setStats(data);
  };

  useSocket({
    queue_stats_update: handleStatsUpdate
  });

  // Fetch initial stats
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axiosInstance.get('/admin/stats');
        setStats(response.data.data);
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading || !stats) {
    return <div className="text-center py-8">Loading statistics...</div>;
  }

  const formatTime = (seconds) => {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Queue Statistics</h2>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-sm font-medium text-gray-500">Pending</h3>
          <p className="text-3xl font-bold text-yellow-600">{stats.pendingCount}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-sm font-medium text-gray-500">Claimed</h3>
          <p className="text-3xl font-bold text-blue-600">{stats.claimedCount}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-sm font-medium text-gray-500">Resolved</h3>
          <p className="text-3xl font-bold text-green-600">{stats.resolvedCount}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-sm font-medium text-gray-500">Resolved (Last Hour)</h3>
          <p className="text-3xl font-bold text-purple-600">{stats.resolvedLastHour}</p>
        </div>
      </div>

      {/* Average Times */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-2">Average Wait Time</h3>
          <p className="text-2xl font-bold text-indigo-600">
            {formatTime(stats.avgWaitSeconds)}
          </p>
          <p className="text-sm text-gray-500 mt-2">Time from submission to claim</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-2">Average Resolve Time</h3>
          <p className="text-2xl font-bold text-indigo-600">
            {formatTime(stats.avgResolveSeconds)}
          </p>
          <p className="text-sm text-gray-500 mt-2">Time from claim to resolution</p>
        </div>
      </div>

      {/* Leaderboard */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold mb-4">Mentor Leaderboard (Last 7 Days)</h3>
        {stats.leaderboard && stats.leaderboard.length > 0 ? (
          <div className="space-y-2">
            {stats.leaderboard.map((entry, index) => (
              <div
                key={entry.mentorId}
                className="flex justify-between items-center p-3 bg-gray-50 rounded-md"
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-indigo-600">#{index + 1}</span>
                  <div>
                    <p className="font-medium">{entry.mentorName}</p>
                    <p className="text-sm text-gray-500">{entry.mentorEmail}</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-green-600">
                  {entry.resolvedCount} resolved
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-4">No data available</p>
        )}
      </div>
    </div>
  );
};

export default AdminStats;


