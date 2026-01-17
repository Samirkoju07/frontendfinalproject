'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import html2pdf from 'html2pdf.js';
import { useSelector } from 'react-redux';
import {
  selectUserRole,
  selectIsAuthenticated,
  selectIsAuthCheckComplete
} from '@/lib/features/authSlice';
import { useRouter } from 'next/navigation';

const API_URL = process.env.NEXT_PUBLIC_FASTAPI_WS_URL
function formatTime(seconds) {
  if (seconds === null || seconds === undefined || seconds < 0) return '00:00';
  seconds = Math.floor(seconds);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  const pad = (num) => num.toString().padStart(2, '0');

  if (h > 0) {
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  } else {
    return `${pad(m)}:${pad(s)}`;
  }
}

// Helper function to format event timestamps explicitly in Nepal Time
function formatEventTime(isoTimestamp) {
  const date = new Date(isoTimestamp);
  if (isNaN(date)) return isoTimestamp;
  // Explicitly set timezone to Asia/Kathmandu (Nepal Time)
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Kathmandu', // Specify Nepal Time
    hour12: false // Use 24-hour format for consistency, adjust if needed
  });
}

const initialUserActivity = {
  name: 'Unknown User',
  ip: 'Unknown IP',
  testStatus: 'disconnected',
  totalFocusLossDuration: 0,
  tabSwitchCount: 0,
  fullscreenExitCount: 0,
  resizeCount: 0,
  lastEventTime: new Date(0),
  lastFocusLossTime: null,
  lastAlertTime: new Date(0),
  eventLog: []
};


export default function Admin() {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const userRole = useSelector(selectUserRole);
  const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete);
  const router = useRouter();
  const [activitySummary, setActivitySummary] = useState(new Map());

  const [filterText, setFilterText] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortColumn, setSortColumn] = useState('lastEventTime');
  const [sortDirection, setSortDirection] = useState('desc');

  const [selectedStudentName, setSelectedStudentName] = useState(null);

  const websocket = useRef(null);
  const isMounted = useRef(true);
  const reconnectTimeout = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    if (isAuthCheckComplete) {
      if (!isAuthenticated || userRole !== 'admin') {
        router.replace('/login?message=Access denied. Admin login required.');
      } 
    } 
  }, [isAuthCheckComplete, isAuthenticated, userRole, router]);

  useEffect(() => {
    isMounted.current = true;

    const connectWebSocket = () => {
      if (websocket.current && (websocket.current.readyState === WebSocket.OPEN || websocket.current.readyState === WebSocket.CONNECTING)) {
        return;
      }

      const ws = new WebSocket(`${API_URL}`);

      ws.onopen = () => {
        if (!isMounted.current) {
          ws.close(1000, 'Component unmounting');
          return;
        }
        websocket.current = ws;
      };

      ws.onmessage = (event) => {
        if (!isMounted.current) {
          return;
        }
        try {
          const data = JSON.parse(event.data);
          if (data && data.user && data.type) {
            const user = data.user;
            const type = data.type;
            // Use the timestamp from the server if available, otherwise client time
            const timestamp = data.timestamp ? new Date(data.timestamp) : new Date();
            const details = data.original_data || {};

            setActivitySummary(prevSummary => {
              const newSummary = new Map(prevSummary);
              const userData = newSummary.get(user) || {
                ...initialUserActivity,
                name: user,
                ip: data.ip || initialUserActivity.ip
              };

              switch (type) {
                case 'join':
                  userData.testStatus = 'active';
                  userData.eventLog.push({ type: 'Joined Test Page', timestamp: timestamp.toISOString(), details: details });
                  break;
                case 'leave':
                  if (userData.lastFocusLossTime) {
                    const duration = (timestamp.getTime() - new Date(userData.lastFocusLossTime).getTime()) / 1000;
                    userData.totalFocusLossDuration += duration;
                    userData.lastFocusLossTime = null;
                    userData.eventLog.push({ type: 'Focus Lost Before Leaving', timestamp: timestamp.toISOString(), details: { duration: duration } });
                  }
                  userData.testStatus = 'left';
                  userData.eventLog.push({ type: 'Left Test Page', timestamp: timestamp.toISOString(), details: details });
                  break;
                case 'tab-switch':
                  if (!userData.lastFocusLossTime) {
                    userData.lastFocusLossTime = timestamp.toISOString();
                    userData.tabSwitchCount++;
                    userData.lastAlertTime = timestamp;
                    userData.eventLog.push({ type: 'Tab Switched Away (Focus Lost)', timestamp: timestamp.toISOString(), details: details });
                  } else {
                    userData.eventLog.push({ type: 'Tab Switched Away Again', timestamp: timestamp.toISOString(), details: details });
                  }
                  break;
                case 'focus-gain':
                  if (userData.lastFocusLossTime) {
                    const start = new Date(userData.lastFocusLossTime);
                    const duration = (timestamp.getTime() - start.getTime()) / 1000;
                    userData.totalFocusLossDuration += duration;
                    userData.lastFocusLossTime = null;
                    userData.lastAlertTime = timestamp;
                    userData.eventLog.push({ type: 'Focus Regained', timestamp: timestamp.toISOString(), details: { duration: duration.toFixed(2), totalAccumulated: userData.totalFocusLossDuration.toFixed(2) } });
                  } else {
                    userData.eventLog.push({ type: 'Focus Regained (No start time)', timestamp: timestamp.toISOString(), details: details });
                  }
                  break;
                case 'fullscreen-exit':
                  userData.fullscreenExitCount++;
                  userData.lastAlertTime = timestamp;
                  userData.eventLog.push({ type: 'Exited Fullscreen', timestamp: timestamp.toISOString(), details: details });
                  break;
                case 'resize':
                  userData.resizeCount++;
                  userData.lastAlertTime = timestamp;
                  userData.eventLog.push({ type: 'Window Resized', timestamp: timestamp.toISOString(), details: { width: details.width, height: details.height } });
                  break;
                case 'test-start':
                  userData.testStatus = 'active';
                  userData.eventLog.push({ type: `Test Started`, timestamp: timestamp.toISOString(), details: { testId: details.testId, field: details.field } });
                  userData.totalFocusLossDuration = 0;
                  userData.tabSwitchCount = 0;
                  userData.fullscreenExitCount = 0;
                  userData.resizeCount = 0;
                  userData.lastFocusLossTime = null;
                  userData.lastAlertTime = timestamp;
                  userData.eventLog.push({ type: '--- NEW TEST INSTANCE ---', timestamp: timestamp.toISOString() });
                  break;
                case 'test-submit-attempt':
                  userData.testStatus = 'submitting';
                  userData.eventLog.push({ type: 'Test Submit Attempted', timestamp: timestamp.toISOString(), details: details });
                  userData.lastAlertTime = timestamp;
                  break;
                case 'test-submit-success':
                  userData.testStatus = 'submitted';
                  userData.eventLog.push({ type: `Test Submitted Successfully`, timestamp: timestamp.toISOString(), details: details });
                  userData.lastAlertTime = timestamp;
                  break;
                case 'test-submit-error':
                  userData.testStatus = 'submit-error';
                  userData.eventLog.push({ type: `Test Submission Failed`, timestamp: timestamp.toISOString(), details: details });
                  userData.lastAlertTime = timestamp;
                  break;
                case 'test-load-error':
                  userData.testStatus = 'load-error';
                  userData.eventLog.push({ type: `Test Load Failed`, timestamp: timestamp.toISOString(), details: details });
                  userData.lastAlertTime = timestamp;
                  break;
                default:
                  console.warn("Admin WS: Unknown event type:", type);
                  userData.eventLog.push({ type: `Unknown Event: ${type}`, timestamp: timestamp.toISOString(), details: details });
              }

              userData.lastEventTime = timestamp;

              newSummary.set(user, userData);
              return newSummary;
            });

          } 
        } catch (e) {
          console.error("Admin WS: Error parsing message:", e);
        }
      };

      ws.onclose = (event) => {
        if (websocket.current === ws) {
          websocket.current = null;
        }
        if (isMounted.current && isAuthenticated && userRole === 'admin') {
          reconnectTimeout.current = setTimeout(connectWebSocket, 3000);
        }
      };

      ws.onerror = (err) => {
        console.error("Admin Alerts WebSocket error:", err);
      };
    };

    if (isAuthCheckComplete && isAuthenticated && userRole === 'admin') {
      connectWebSocket();
    }

    return () => {
      isMounted.current = false;

      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
        reconnectTimeout.current = null;
      }

      if (websocket.current && websocket.current.readyState === WebSocket.OPEN) {
        try {
          websocket.current.close(1000, 'Component unmounting');
        } catch (e) {
          console.error("Error during Admin WebSocket close on unmount:", e);
        }
      }
      websocket.current = null;


      setActivitySummary(new Map());
      setSelectedStudentName(null);
    };

  }, [isAuthCheckComplete, isAuthenticated, userRole]);


  const filteredAndSortedSummary = useMemo(() => {
    const students = Array.from(activitySummary.values());

    const filtered = students.filter(userData => {
      const matchesFilterText = filterText === '' ||
        userData.name.toLowerCase().includes(filterText.toLowerCase()) ||
        userData.ip.toLowerCase().includes(filterText.toLowerCase());

      const matchesStatus = statusFilter === 'all' || userData.testStatus === statusFilter;

      return matchesFilterText && matchesStatus;
    });

    const sorted = filtered.sort((a, b) => {
      let valueA, valueB;

      switch (sortColumn) {
        case 'name':
          valueA = a.name.toLowerCase();
          valueB = b.name.toLowerCase();
          break;
        case 'ip':
          valueA = a.ip.toLowerCase();
          valueB = b.ip.toLowerCase();
          break;
        case 'testStatus':
          valueA = a.testStatus.toLowerCase();
          valueB = b.testStatus.toLowerCase();
          break;
        case 'tabSwitchCount':
        case 'fullscreenExitCount':
        case 'resizeCount':
          valueA = a[sortColumn];
          valueB = b[sortColumn];
          break;
        case 'totalFocusLossDuration':
          valueA = a.totalFocusLossDuration;
          valueB = b.totalFocusLossDuration;
          break;
        case 'lastEventTime':
          valueA = a.lastEventTime.getTime();
          valueB = b.lastEventTime.getTime();
          break;
        case 'lastAlertTime':
          valueA = a.lastAlertTime ? new Date(a.lastAlertTime).getTime() : 0;
          valueB = b.lastAlertTime ? new Date(b.lastAlertTime).getTime() : 0;
          break;
        default:
          valueA = 0;
          valueB = 0;
      }

      if (valueA < valueB) {
        return sortDirection === 'asc' ? -1 : 1;
      }
      if (valueA > valueB) {
        return sortDirection === 'asc' ? 1 : -1;
      }
      return 0;
    });

    return sorted;
  }, [activitySummary, filterText, statusFilter, sortColumn, sortDirection]);

  const generatePdf = () => {
    const tableElement = contentRef.current?.querySelector('table');
    if (!tableElement) {
      return;
    }

    const opt = {
      margin: 10,
      filename: `admin_activity_summary_${new Date().toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().from(tableElement).set(opt).save()
      .then(() => {
        console.log("PDF generated successfully.");
      })
      .catch(error => {
        console.error("PDF generation failed:", error);
      });
  };

  const handleRowClick = (userName) => {
    setSelectedStudentName(userName);
  };

  const clearSelectedStudent = () => {
    setSelectedStudentName(null);
  };

  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const selectedStudent = selectedStudentName ? activitySummary.get(selectedStudentName) : null;

  const getRowHighlightStyle = (userData) => {
    if (!userData.lastAlertTime) return {};

    const timeSinceLastAlert = (new Date().getTime() - new Date(userData.lastAlertTime).getTime()) / 1000;

    if (timeSinceLastAlert < 10) {
      return { backgroundColor: '#ffe0e0' };
    } else if (timeSinceLastAlert < 60) {
      return { backgroundColor: '#fff0e0' };
    }
    return {};
  };

  if (!isAuthCheckComplete) {
    return <div style={styles.container}><p>Checking admin status...</p></div>;
  }

  if (!isAuthenticated || userRole !== 'admin') {
    return <div style={styles.container}><p style={{ color: 'red' }}>Access Denied.</p></div>;
  }


  return (
    <div style={styles.container}>
      <h1>👨‍💻 Admin Monitoring Panel (Activity Summary)</h1>

      <div style={styles.controls}>
        <input
          type="text"
          placeholder="Filter by user or IP"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          style={styles.filterInput}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={styles.statusFilter}>
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="submitted">Submitted</option>
          <option value="left">Left</option>
          <option value="submitting">Submitting</option>
          <option value="error">Error</option>
          <option value="loading">Loading</option>
          <option value="disconnected">Disconnected</option>
          <option value="unknown">Unknown</option>
        </select>
        <button onClick={generatePdf} style={styles.pdfButton}>
          Download Summary (PDF)
        </button>
      </div>


      <div style={styles.tableContainer} ref={contentRef}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th} onClick={() => handleSort('name')}>
                User {sortColumn === 'name' && (sortDirection === 'asc' ? '▲' : '▼')}
              </th>
              <th style={styles.th} onClick={() => handleSort('ip')}>
                IP {sortColumn === 'ip' && (sortDirection === 'asc' ? '▲' : '▼')}
              </th>
              <th style={styles.th} onClick={() => handleSort('testStatus')}>
                Status {sortColumn === 'testStatus' && (sortDirection === 'asc' ? '▲' : '▼')}
              </th>
              <th style={styles.th} onClick={() => handleSort('tabSwitchCount')}>
                Tab Switches {sortColumn === 'tabSwitchCount' && (sortDirection === 'asc' ? '▲' : '▼')}
              </th>
              <th style={styles.th} onClick={() => handleSort('totalFocusLossDuration')}>
                Total Focus Loss {sortColumn === 'totalFocusLossDuration' && (sortDirection === 'asc' ? '▲' : '▼')}
              </th>
              <th style={styles.th} onClick={() => handleSort('fullscreenExitCount')}>
                FS Exits {sortColumn === 'fullscreenExitCount' && (sortDirection === 'asc' ? '▲' : '▼')}
              </th>
              <th style={styles.th} onClick={() => handleSort('resizeCount')}>
                Resizes {sortColumn === 'resizeCount' && (sortDirection === 'asc' ? '▲' : '▼')}
              </th>
              <th style={styles.th} onClick={() => handleSort('lastEventTime')}>
                Last Event {sortColumn === 'lastEventTime' && (sortDirection === 'asc' ? '▲' : '▼')}
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSortedSummary.length > 0 ? (
              filteredAndSortedSummary.map(userData => (
                <tr
                  key={userData.name}
                  style={{ ...styles.tr, ...getRowHighlightStyle(userData), cursor: 'pointer', fontWeight: selectedStudentName === userData.name ? 'bold' : 'normal' }}
                  onClick={() => handleRowClick(userData.name)}
                >
                  <td style={styles.td}>{userData.name}</td>
                  <td style={styles.td}>{userData.ip}</td>
                  <td style={styles.td}>{userData.testStatus}</td>
                  <td style={styles.td}>{userData.tabSwitchCount}</td>
                  <td style={styles.td}>{formatTime(userData.totalFocusLossDuration)}</td>
                  <td style={styles.td}>{userData.fullscreenExitCount}</td>
                  <td style={styles.td}>{userData.resizeCount}</td>
                  {/* Modified to explicitly show Nepal Time */}
                  <td style={styles.td}>
                    {userData.lastEventTime.toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                      timeZone: 'Asia/Kathmandu', // Specify Nepal Time
                      hour12: false // Use 24-hour format
                    })} NPST {/* Adding NPST label for clarity */}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" style={{ ...styles.td, textAlign: 'center' }}>
                  {activitySummary.size === 0 ? 'No active student sessions yet.' : 'No students match the current filter criteria.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* --- Student Detail View (Event Log) --- */}
      {selectedStudent && (
        <div style={styles.detailContainer}>
          <h3 style={{ marginTop: '1rem', marginBottom: '0.5rem' }}>
            Event Log for {selectedStudent.name} ({selectedStudent.ip})
            <button onClick={clearSelectedStudent} style={styles.closeButton}>X</button>
          </h3>
          <div style={styles.eventLog}>
            {selectedStudent.eventLog.length > 0 ? (
              selectedStudent.eventLog.slice().reverse().map((event, index) => (
                <div key={index} style={styles.eventLogEntry}>
                  {/* Using the updated formatEventTime helper */}
                  <span style={styles.eventLogTimestamp}>{formatEventTime(event.timestamp)}</span>
                  <span style={styles.eventLogType}>{event.type}</span>
                  {event.details && Object.keys(event.details).length > 0 && (
                    <span style={styles.eventLogDetails}>
                      ({Object.entries(event.details).map(([key, value]) =>
                        `${key}: ${typeof value === 'number' && key !== 'width' && key !== 'height' ? value.toFixed(2) : value}`
                      ).join(', ')})
                    </span>
                  )}
                </div>
              ))
            ) : (
              <p>No events recorded for this student yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '1rem',
    fontFamily: 'sans-serif',
    backgroundColor: '#f9f9f9',
    minHeight: '100vh'
  },
  controls: {
    marginBottom: '1rem',
    display: 'flex',
    gap: '10px',
    alignItems: 'center'
  },
  filterInput: {
    padding: '8px',
    border: '1px solid #ccc',
    borderRadius: '4px'
  },
  statusFilter: {
    padding: '8px',
    border: '1px solid #ccc',
    borderRadius: '4px'
  },
  pdfButton: {
    padding: '8px 15px',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    marginLeft: 'auto'
  },
  tableContainer: {
    maxHeight: '60vh',
    overflowY: 'auto',
    border: '1px solid #ddd',
    borderRadius: '4px',
    backgroundColor: '#fff'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.9em',
  },
  th: {
    padding: '10px 8px',
    border: '1px solid #ddd',
    textAlign: 'left',
    backgroundColor: '#e2e2e2',
    cursor: 'pointer',
    position: 'sticky',
    top: 0,
    zIndex: 1
  },
  tr: {
    borderBottom: '1px solid #eee',
    transition: 'background-color 0.3s ease'
  },
  td: {
    padding: '8px',
    border: '1px solid #eee',
  },
  detailContainer: {
    marginTop: '1.5rem',
    padding: '1rem',
    border: '1px solid #ccc',
    borderRadius: '4px',
    backgroundColor: '#fff'
  },
  closeButton: {
    marginLeft: '10px',
    backgroundColor: '#dc3545',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    padding: '2px 8px',
    fontSize: '0.8em'
  },
  eventLog: {
    maxHeight: '300px',
    overflowY: 'auto',
    border: '1px solid #eee',
    padding: '10px',
    borderRadius: '4px'
  },
  eventLogEntry: {
    marginBottom: '5px',
    paddingBottom: '5px',
    borderBottom: '1px dotted #eee',
    fontSize: '0.85em'
  },
  eventLogTimestamp: {
    marginRight: '10px',
    fontWeight: 'bold',
    color: '#555'
  },
  eventLogType: {
    fontWeight: 'bold',
    marginRight: '5px'
  },
  eventLogDetails: {
    fontStyle: 'italic',
    color: '#777'
  }
};