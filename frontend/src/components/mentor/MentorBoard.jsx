import { useState, useEffect } from 'react';
import { useSocket } from '../../hooks/useSocket';
import { ticketService } from '../../services/ticket.service';
import { useAuth } from '../../hooks/useAuth';
import TicketCard from './TicketCard';
import toast from 'react-hot-toast';

const MentorBoard = () => {
  const { user } = useAuth();
  const [pendingTickets, setPendingTickets] = useState([]);
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claimingTicketId, setClaimingTicketId] = useState(null);

  // Socket event handlers
  const handleNewTicket = (data) => {
    setPendingTickets(prev => [data.ticket, ...prev]);
    toast.success('New ticket available!');
  };

  const handleTicketClaimed = (data) => {
    // Remove from pending if it's not mine
    if (data.mentorId !== user?.id) {
      setPendingTickets(prev => prev.filter(t => t._id !== data.ticketId));
    } else {
      // Move to my tickets if I claimed it
      const ticket = pendingTickets.find(t => t._id === data.ticketId);
      if (ticket) {
        setPendingTickets(prev => prev.filter(t => t._id !== data.ticketId));
        setMyTickets(prev => [data.ticket, ...prev]);
        toast.success('Ticket claimed successfully!');
      }
    }
  };

  const handleTicketResolved = (data) => {
    setMyTickets(prev => prev.filter(t => t._id !== data.ticketId));
    toast.success('Ticket resolved!');
  };

  // Set up socket listeners
  const { socket, isConnected } = useSocket({
    new_ticket: handleNewTicket,
    ticket_claimed: handleTicketClaimed,
    ticket_resolved: handleTicketResolved
  });

  // Handle reconnect - sync queue state
  useEffect(() => {
    if (socket && isConnected) {
      const syncTickets = async () => {
        try {
          // Fetch pending tickets
          const pendingResponse = await ticketService.getTickets({ status: 'PENDING' });
          setPendingTickets(pendingResponse.data || []);

          // Fetch my claimed tickets
          const myTicketsResponse = await ticketService.getTickets({ status: 'CLAIMED' });
          const myInProgressResponse = await ticketService.getTickets({ status: 'IN_PROGRESS' });
          setMyTickets([...(myTicketsResponse.data || []), ...(myInProgressResponse.data || [])]);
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

  // Fetch initial tickets
  useEffect(() => {
    const fetchTickets = async () => {
      try {
        // Fetch pending tickets
        const pendingResponse = await ticketService.getTickets({ status: 'PENDING' });
        setPendingTickets(pendingResponse.data || []);

        // Fetch my claimed tickets
        const myTicketsResponse = await ticketService.getTickets({ status: 'CLAIMED' });
        const myInProgressResponse = await ticketService.getTickets({ status: 'IN_PROGRESS' });
        setMyTickets([...(myTicketsResponse.data || []), ...(myInProgressResponse.data || [])]);
      } catch (error) {
        toast.error('Failed to load tickets');
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, []);

  const handleClaim = async (ticketId) => {
    // Disable button and show loading state
    setClaimingTicketId(ticketId);
    
    try {
      const response = await ticketService.claimTicket(ticketId);
      // Socket event will update the UI automatically
      toast.success('Ticket claimed successfully!');
    } catch (error) {
      const errorMessage = error.response?.data?.error?.message || 'Failed to claim ticket';
      
      // Check if it's a 409 conflict (already claimed)
      if (error.response?.status === 409) {
        toast.error('Ticket already claimed by another mentor');
      } else {
        toast.error(errorMessage);
      }
    } finally {
      // Re-enable button
      setClaimingTicketId(null);
    }
  };

  const handleResolve = async (ticketId) => {
    try {
      await ticketService.resolveTicket(ticketId);
      // Socket event will update the UI
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Failed to resolve ticket');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading tickets...</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Pending Tickets Column */}
      <div>
        <h2 className="text-xl font-bold mb-4">Pending Tickets ({pendingTickets.length})</h2>
        <div className="space-y-4">
          {pendingTickets.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No pending tickets</p>
          ) : (
            pendingTickets.map(ticket => (
              <TicketCard
                key={ticket._id}
                ticket={ticket}
                onClaim={handleClaim}
                isMine={false}
                isClaiming={claimingTicketId === ticket._id}
              />
            ))
          )}
        </div>
      </div>

      {/* My Tickets Column */}
      <div>
        <h2 className="text-xl font-bold mb-4">My Queue ({myTickets.length})</h2>
        <div className="space-y-4">
          {myTickets.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No claimed tickets</p>
          ) : (
            myTickets.map(ticket => (
              <TicketCard
                key={ticket._id}
                ticket={ticket}
                onResolve={handleResolve}
                isMine={true}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default MentorBoard;


