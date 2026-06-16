import { useEffect, useState } from 'react';
import { fetchRecallRequests, updateRecallRequest } from '../api';
import { RecallRequest } from '../types';
import { useAuth } from '../AuthContext';

export default function SellerReturnsPage() {
  const { session } = useAuth();
  const [requests, setRequests] = useState<RecallRequest[]>([]);

  useEffect(() => {
    if (!session?.sellerId) return;
    fetchRecallRequests(session.token)
      .then((data) => {
        setRequests(data.filter((request) => request.seller_id === session.sellerId));
      })
      .catch(console.error);
  }, [session]);

  const handleAction = async (id: number, status: string) => {
    if (!session) return;
    const updated = await updateRecallRequest(session.token, id, status).catch(console.error);

    if (updated) {
      setRequests((current) => current.filter((request) => request.id !== id));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Return Requests</h1>
          <p>Handle returns requested by the admin.</p>
        </div>
      </div>

      <div className="card">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Wig</th>
                <th>Barcode</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td>{request.wig_name} / {request.wig_color} / {request.wig_size}</td>
                  <td>{request.barcode}</td>
                  <td>{request.status}</td>
                  <td>
                    <button onClick={() => handleAction(request.id, 'returned')}>Ship Back</button>
                    <button onClick={() => handleAction(request.id, 'declined')}>Decline</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
