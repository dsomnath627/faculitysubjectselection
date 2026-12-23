
import "./ActivityLogs.css";
import { useEffect, useMemo, useState } from "react";

import {
  History,
  Search,
  RefreshCw,
  ShieldCheck,
  User,
  Calendar,
  Activity,
} from "lucide-react";

import { supabase } from "../services/supabase";
import toast from "react-hot-toast";

const ActivityLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");

  // Load activity logs
  const loadLogs = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from("activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;

      setLogs(data || []);
    } catch (error) {
      console.error("Activity Logs Error:", error);
      toast.error(error.message || "Unable to load activity logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  // Filter logs
  const filteredLogs = useMemo(() => {
    const query = search.toLowerCase().trim();

    return logs.filter((log) => {
      const matchesSearch =
        !query ||
        log.action?.toLowerCase().includes(query) ||
        log.description?.toLowerCase().includes(query) ||
        log.entity_type?.toLowerCase().includes(query);

      const matchesAction =
        actionFilter === "all" ||
        log.action === actionFilter;

      return matchesSearch && matchesAction;
    });
  }, [logs, search, actionFilter]);

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getActionClass = (action = "") => {
    const value = action.toLowerCase();

    if (value.includes("create") || value.includes("add")) {
      return "log-create";
    }

    if (value.includes("delete") || value.includes("remove")) {
      return "log-delete";
    }

    if (value.includes("update") || value.includes("edit")) {
      return "log-update";
    }

    if (value.includes("login")) {
      return "log-login";
    }

    return "log-default";
  };

  const actionOptions = [
    ...new Set(logs.map((log) => log.action).filter(Boolean)),
  ];

  return (
    <div className="activity-logs-page">

      {/* HEADER */}
      <div className="activity-heading">
        <div>
          <h2>Activity Logs</h2>
          <p>Monitor administrative activities and system changes.</p>
        </div>

        <button
          type="button"
          className="activity-refresh-btn"
          onClick={loadLogs}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* STATISTICS */}
      <div className="activity-stats">

        <div className="activity-stat-card">
          <div className="activity-stat-icon blue">
            <History size={22} />
          </div>
          <div>
            <span>Total Activities</span>
            <h3>{logs.length}</h3>
          </div>
        </div>

        <div className="activity-stat-card">
          <div className="activity-stat-icon green">
            <Activity size={22} />
          </div>
          <div>
            <span>Filtered Activities</span>
            <h3>{filteredLogs.length}</h3>
          </div>
        </div>

        <div className="activity-stat-card">
          <div className="activity-stat-icon orange">
            <ShieldCheck size={22} />
          </div>
          <div>
            <span>Recorded Events</span>
            <h3>{actionOptions.length}</h3>
          </div>
        </div>

      </div>

      {/* LOG TABLE */}
      <div className="activity-table-card">

        <div className="activity-table-heading">
          <div>
            <h3>System Activity History</h3>
            <p>Latest administrative activity records.</p>
          </div>
        </div>

        {/* FILTERS */}
        <div className="activity-filters">

          <div className="activity-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search activity, description..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={actionFilter}
            onChange={(event) => setActionFilter(event.target.value)}
          >
            <option value="all">All Activities</option>

            {actionOptions.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>

        </div>

        {/* TABLE */}
        <div className="table-responsive">
          <table className="activity-table">

            <thead>
              <tr>
                <th>SL</th>
                <th>ACTIVITY</th>
                <th>DESCRIPTION</th>
                <th>ENTITY</th>
                <th>ADMINISTRATOR</th>
                <th>DATE & TIME</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="activity-empty">
                    Loading activity logs...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="activity-empty">
                    No activity records found.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, index) => (
                  <tr key={log.id || index}>

                    <td>{index + 1}</td>

                    <td>
                      <span
                        className={`activity-badge ${getActionClass(log.action)}`}
                      >
                        {log.action || "Unknown"}
                      </span>
                    </td>

                    <td>
                      {log.description || "—"}
                    </td>

                    <td>
                      {log.entity_type || "—"}
                    </td>

                    <td>
                      <div className="activity-admin-cell">
                        <User size={15} />
                        {log.admin_id || "System"}
                      </div>
                    </td>

                    <td>
                      <div className="activity-date-cell">
                        <Calendar size={14} />
                        {formatDate(log.created_at)}
                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>

          </table>
        </div>

        <div className="activity-table-footer">
          Showing {filteredLogs.length} of {logs.length} records
        </div>

      </div>
    </div>
  );
};

export default ActivityLogs;
