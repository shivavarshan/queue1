const TicketCard = ({ ticket, onClaim, onResolve, isMine = false, isClaiming = false }) => {
  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'HIGH':
        return 'bg-red-100 text-red-800';
      case 'MEDIUM':
        return 'bg-yellow-100 text-yellow-800';
      case 'LOW':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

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
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-4 border-l-4 border-indigo-500">
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-lg font-semibold text-gray-900">{ticket.title}</h3>
        <div className="flex gap-2">
          <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(ticket.priority)}`}>
            {ticket.priority}
          </span>
          <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(ticket.status)}`}>
            {ticket.status}
          </span>
        </div>
      </div>
      
      <p className="text-gray-600 text-sm mb-3">{ticket.description}</p>
      
      <div className="flex justify-between items-center text-xs text-gray-500 mb-3">
        <span>Student: {ticket.studentId?.name || 'Unknown'}</span>
        <span>Created: {new Date(ticket.createdAt).toLocaleString()}</span>
      </div>
      
      {ticket.claimedAt && (
        <div className="text-xs text-gray-500 mb-3">
          Claimed: {new Date(ticket.claimedAt).toLocaleString()}
        </div>
      )}
      
      {ticket.location && (
        <div className="text-xs text-gray-500 mb-3">
          Location: {ticket.location}
        </div>
      )}
      
      <div className="flex gap-2">
        {ticket.status === 'PENDING' && !isMine && onClaim && (
          <button
            onClick={() => onClaim(ticket._id)}
            disabled={isClaiming}
            className={`px-4 py-2 bg-indigo-600 text-white rounded-md text-sm font-medium ${
              isClaiming 
                ? 'opacity-50 cursor-not-allowed' 
                : 'hover:bg-indigo-700'
            }`}
          >
            {isClaiming ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Claiming...
              </span>
            ) : (
              'Claim'
            )}
          </button>
        )}
        
        {isMine && ticket.status !== 'RESOLVED' && ticket.status !== 'CANCELLED' && onResolve && (
          <button
            onClick={() => onResolve(ticket._id)}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm font-medium"
          >
            Resolve
          </button>
        )}
      </div>
    </div>
  );
};

export default TicketCard;


