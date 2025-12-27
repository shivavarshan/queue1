import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { ticketService } from '../services/ticket.service';
import SubmitTicket from '../components/student/SubmitTicket';
import toast from 'react-hot-toast';

const StudentPage = () => {
  const { user, logout } = useAuth();
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  // Socket handlers
  const handleMyTicketUpdate = (data) => {
    // Handle my_ticket_update event (when ticket is claimed)
    setMyTickets(prev =>
      prev.map(ticket =>
        ticket._id === data.ticketId
          ? { ...ticket, ...data.ticket, status: 'CLAIMED', mentorId: data.mentorId, claimedAt: data.claimedAt }
          : ticket
      )
    );
    toast.success('Your ticket has been claimed by a mentor!');
  };

  const handleTicketResolved = (data) => {
    setMyTickets(prev =>
      prev.map(ticket =>
        ticket._id === data.ticketId
          ? { ...ticket, ...data.ticket, status: 'RESOLVED', resolvedAt: data.resolvedAt }
          : ticket
      )
    );
    toast.success('Your ticket has been resolved!');
  };

  const { socket, isConnected } = useSocket({
    my_ticket_update: handleMyTicketUpdate,
    ticket_resolved: handleTicketResolved
  });

  // Handle reconnect - sync queue state
  const lastSyncRef = useRef(0);

  useEffect(() => {
    if (socket && isConnected) {
      const syncTickets = async () => {
        try {
          // Debounce frequent reconnect-triggered syncs to avoid flooding the API
          const now = Date.now();
          if (now - (lastSyncRef.current || 0) < 10000) {
            return; // skip if last sync was less than 10s ago
          }
          lastSyncRef.current = now;

          const resp = await ticketService.getTickets();
          // Normalize possible response shapes into an array
          const tickets = Array.isArray(resp)
            ? resp
            : Array.isArray(resp?.data)
            ? resp.data
            : Array.isArray(resp?.data?.data)
            ? resp.data.data
            : [];
          setMyTickets(tickets);
        } catch (error) {
          console.error('Failed to sync tickets on reconnect:', error);
        }
      };

      // Sync on initial connect and reconnect
      socket.on('connect', syncTickets);
      socket.on('reconnect', syncTickets);

      return () => {
        socket.off('connect', syncTickets);
        socket.off('reconnect', syncTickets);
      };
    }
  }, [socket, isConnected]);

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const resp = await ticketService.getTickets();
        const tickets = Array.isArray(resp)
          ? resp
          : Array.isArray(resp?.data)
          ? resp.data
          : Array.isArray(resp?.data?.data)
          ? resp.data.data
          : [];
        setMyTickets(tickets);
      } catch (error) {
        toast.error('Failed to load tickets');
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'CLAIMED':
        return 'bg-blue-100 text-blue-800';
      case 'IN_PROGRESS':
        return 'bg-purple-100 text-purple-800';
      case 'RESOLVED':
        return 'bg-green-100 text-green-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-xl font-bold">QUEUE - Student Dashboard</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">Welcome, {user?.name}</span>
              <button
                onClick={logout}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <SubmitTicket />

        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-4">My Tickets</h2>
          {loading ? (
            <div className="text-center py-8">Loading...</div>
          ) : myTickets.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No tickets submitted yet</p>
          ) : (
            <div className="space-y-4">
              {myTickets.map(ticket => (
                <div key={ticket._id} className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-semibold">{ticket.title}</h3>
                    <span className={`px-3 py-1 rounded text-sm font-medium ${getStatusColor(ticket.status)}`}>
                      {ticket.status}
                    </span>
                  </div>
                  <p className="text-gray-600 mb-3">{ticket.description}</p>
                  <div className="text-sm text-gray-500">
                    <p>Created: {new Date(ticket.createdAt).toLocaleString()}</p>
                    {ticket.claimedAt && (
                      <p>Claimed: {new Date(ticket.claimedAt).toLocaleString()}</p>
                    )}
                    {ticket.resolvedAt && (
                      <p>Resolved: {new Date(ticket.resolvedAt).toLocaleString()}</p>
                    )}
                    {ticket.mentorId && (
                      <p>Mentor: {ticket.mentorId.name || 'Unknown'}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentPage;


