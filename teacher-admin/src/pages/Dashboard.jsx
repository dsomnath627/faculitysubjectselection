
import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { useAuth } from "../context/AuthContext";

import {
  Users,
  CalendarDays,
  BookOpen,
  FlaskConical,
  FileCheck,
  Clock,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";

const Dashboard = () => {
  const { profile } = useAuth();

  const [stats, setStats] = useState({
    faculty: 0,
    semesters: 0,
    theory: 0,
    practical: 0,
    submissions: 0,
  });

  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [errors, setErrors] = useState([]);

  const loadDashboard = async () => {
    setLoading(true);
    setErrors([]);

    const queries = [
      {
        key: "faculty",
        table: "profiles",
        filters: (q) => q.eq("role", "faculty"),
      },
      {
        key: "semesters",
        table: "semesters",
      },
      {
        key: "theory",
        table: "semester_sessions",
        filters: (q) => q.eq("session_type", "theory"),
      },
      {
        key: "practical",
        table: "semester_sessions",
        filters: (q) => q.eq("session_type", "practical"),
      },
      {
        key: "submissions",
        table: "faculty_selections",
        filters: (q) => q.in("submission_status", ["submitted", "locked"]),
      },
    ];

    const results = await Promise.all(
      queries.map(async (item) => {
        let query = supabase
          .from(item.table)
          .select("*", { count: "exact", head: true });

        if (item.filters) query = item.filters(query);

        const { count, error } = await query;

        return {
          key: item.key,
          count: count ?? 0,
          error: error?.message,
        };
      })
    );

    const nextStats = { ...stats };
    const failedQueries = [];

    results.forEach((result) => {
      if (result.error) {
        failedQueries.push(`${result.key}: ${result.error}`);
      } else {
        nextStats[result.key] = result.count;
      }
    });

    setStats(nextStats);
    setErrors(failedQueries);

    // Activity logs are visible only to authorized admins.
    const { data, error } = await supabase
      .from("activity_logs")
      .select("id, action, entity_type, created_at")
      .order("created_at", { ascending: false })
      .limit(6);

    if (!error) {
      setActivities(data || []);
    } else {
      setActivities([]);
    }

    setLastUpdated(new Date());
    setLoading(false);
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const cards = [
    {
      title: "Total Faculty",
      value: stats.faculty,
      icon: Users,
      color: "blue",
      subtitle: "Registered faculty",
    },
    {
      title: "Total Semesters",
      value: stats.semesters,
      icon: CalendarDays,
      color: "purple",
      subtitle: "Academic semesters",
    },
    {
      title: "Theory Sessions",
      value: stats.theory,
      icon: BookOpen,
      color: "cyan",
      subtitle: "Configured sessions",
    },
    {
      title: "Practical Sessions",
      value: stats.practical,
      icon: FlaskConical,
      color: "green",
      subtitle: "Configured sessions",
    },
    {
      title: "Submissions",
      value: stats.submissions,
      icon: FileCheck,
      color: "orange",
      subtitle: "Submitted or locked",
    },
  ];

  const formatDate = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="dashboard-page">

      <div className="page-heading">
        <div>
          <h2>Dashboard</h2>
          <p>
            Welcome back, {profile?.full_name || "Administrator"}.
            Here's your academic overview.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={loadDashboard}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? "spin" : ""} />
          Refresh
        </button>
      </div>

      {errors.length > 0 && (
        <div className="dashboard-warning">
          Some dashboard statistics could not be loaded.
          Check the relevant Supabase RLS permissions.
        </div>
      )}

      <div className="dashboard-welcome">
        <div>
          <span>ADMINISTRATION OVERVIEW</span>
          <h3>Manage Your Academic Activities</h3>
          <p>
            Monitor semesters, faculty and subject selection
            activities from one place.
          </p>
        </div>

        <div className="welcome-icon">
          <CalendarDays size={65} />
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="stat-card" key={card.title}>
              <div className={`stat-icon ${card.color}`}>
                <Icon size={23} />
              </div>

              <div className="stat-details">
                <span>{card.title}</span>
                <h3>
                  {loading ? "..." : card.value}
                </h3>
                <small>{card.subtitle}</small>
              </div>

              <ArrowUpRight className="stat-arrow" size={19} />
            </div>
          );
        })}
      </div>

      <div className="dashboard-bottom-grid">

        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h4>Recent Activities</h4>
              <p>Latest administrative operations</p>
            </div>

            <Clock size={20} />
          </div>

          {activities.length === 0 ? (
            <div className="empty-state">
              {loading
                ? "Loading activities..."
                : "No recent activities available."}
            </div>
          ) : (
            <div className="activity-list">
              {activities.map((activity) => (
                <div className="activity-item" key={activity.id}>
                  <div className="activity-dot" />

                  <div className="activity-info">
                    <strong>{activity.action}</strong>
                    <span>{activity.entity_type}</span>
                  </div>

                  <small>{formatDate(activity.created_at)}</small>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h4>System Information</h4>
              <p>Current administrator details</p>
            </div>
          </div>

          <div className="system-info">
            <div>
              <span>Administrator</span>
              <strong>{profile?.full_name}</strong>
            </div>

            <div>
              <span>Role</span>
              <strong>
                {profile?.role === "super_admin"
                  ? "Super Admin"
                  : "Sub Admin"}
              </strong>
            </div>

            <div>
              <span>Account Status</span>
              <strong className="status-active">
                {profile?.account_status}
              </strong>
            </div>

            <div>
              <span>Last Dashboard Update</span>
              <strong>
                {lastUpdated
                  ? lastUpdated.toLocaleTimeString("en-IN")
                  : "-"}
              </strong>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
};

export default Dashboard;
