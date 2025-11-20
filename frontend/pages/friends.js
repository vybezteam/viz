import { useState, useEffect } from 'react';
import axios from 'axios';

function FriendRequests({ onAccept, onDecline }) {
  const [requests, setRequests] = useState([]);
  useEffect(() => {
    axios.get('/api/friends/requests').then(res => setRequests(res.data));
  }, []);
  return (
    <div className="mb-4">
      <h3 className="font-bold mb-2">Friend Requests</h3>
      {requests.length === 0 && <div>No requests.</div>}
      {requests.map(r => (
        <div key={r.id} className="flex items-center gap-2 mb-1">
          <span>@{r.sender_username}</span>
          <button className="bg-green-600 text-white px-2 py-1 rounded" onClick={() => onAccept(r.sender_id)}>Accept</button>
          <button className="bg-red-600 text-white px-2 py-1 rounded" onClick={() => onDecline(r.sender_id)}>Decline</button>
        </div>
      ))}
    </div>
  );
}

function FriendsList({ onSelect, selectedId }) {
  const [friends, setFriends] = useState([]);
  useEffect(() => {
    axios.get('/api/friends').then(res => setFriends(res.data));
  }, []);
  return (
    <div className="mb-4">
      <h3 className="font-bold mb-2">Friends</h3>
      {friends.length === 0 && <div>No friends yet.</div>}
      {friends.map(f => (
        <div key={f.id}>
          <button className={`px-2 py-1 rounded ${selectedId === f.id ? 'bg-blue-200' : 'bg-gray-100'}`} onClick={() => onSelect(f.id)}>
            @{f.username} {f.name && `(${f.name})`}
          </button>
        </div>
      ))}
    </div>
  );
}

function ChatWindow({ friendId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  useEffect(() => {
    if (!friendId) return;
    axios.get(`/api/messages/${friendId}`).then(res => setMessages(res.data));
  }, [friendId]);
  const send = async e => {
    e.preventDefault();
    if (!text.trim()) return;
    await axios.post('/api/messages', { receiver_id: friendId, content: text });
    setText('');
    const res = await axios.get(`/api/messages/${friendId}`);
    setMessages(res.data);
  };
  if (!friendId) return <div className="p-4">Select a friend to chat.</div>;
  return (
    <div className="flex flex-col h-96 border rounded p-2">
      <div className="flex-1 overflow-y-auto mb-2">
        {messages.map(m => (
          <div key={m.id} className={`mb-1 ${m.sender_id === friendId ? 'text-left' : 'text-right'}`}>
            <span className="inline-block px-2 py-1 rounded bg-gray-200">{m.content}</span>
            <span className="text-xs text-gray-400 ml-2">{new Date(m.created_at).toLocaleTimeString()}</span>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input className="flex-1 border rounded p-1" value={text} onChange={e => setText(e.target.value)} placeholder="Type a message..." />
        <button className="bg-blue-600 text-white px-3 py-1 rounded" type="submit">Send</button>
      </form>
    </div>
  );
}

export default function FriendsChat() {
  const [selected, setSelected] = useState(null);
  const handleAccept = async (sender_id) => {
    await axios.post('/api/friends/accept', { sender_id });
    window.location.reload();
  };
  const handleDecline = async (sender_id) => {
    await axios.post('/api/friends/decline', { sender_id });
    window.location.reload();
  };
  return (
    <div className="max-w-2xl mx-auto p-4">
      <h2 className="text-2xl font-bold mb-4">Friends & Chat</h2>
      <FriendRequests onAccept={handleAccept} onDecline={handleDecline} />
      <div className="flex gap-4">
        <div className="w-1/3">
          <FriendsList onSelect={setSelected} selectedId={selected} />
        </div>
        <div className="flex-1">
          <ChatWindow friendId={selected} />
        </div>
      </div>
    </div>
  );
}
