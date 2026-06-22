import { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

const BASE = "http://localhost:9002";

export default function FindDoctor() {
  const [searchType, setSearchType] = useState("id");
  const [query,      setQuery]      = useState("");
  const [results,    setResults]    = useState([]);
  const [loading,    setLoading]    = useState(false);

  const headers = { Authorization: "Bearer " + localStorage.getItem("token") };

  async function handleChange(e) {
    const val = e.target.value;

    // Validation
    if (searchType === "id" && val !== "" && !/^\d+$/.test(val)) return;
    if (searchType === "name" && val !== "" && !/^[a-zA-Z\s]*$/.test(val)) return;

    setQuery(val);

    if (!val.trim()) { setResults([]); return; }

    setLoading(true);
    try {
      if (searchType === "id") {
        const res = await axios.get(`${BASE}/api/doctor/get/${val.trim()}`, { headers });
        setResults([res.data]);
      } else {
        const res = await axios.get(`${BASE}/api/doctor/search?name=${encodeURIComponent(val.trim())}`, { headers });
        setResults(res.data || []);
      }
    } catch (err) {
      if (err.response?.status === 404) setResults([]);
      else toast.error(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleTypeSwitch(type) {
    setSearchType(type);
    setQuery("");
    setResults([]);
  }

  return (
    <div className="mt-3">

      {}
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-2">
        <h4 className="mb-0 fw-bold">🩺 Find Doctor</h4>

        <div className="d-flex align-items-center gap-2">
          {}
          <div className="btn-group">
            <button type="button"
              className={`btn btn-sm ${searchType === "id" ? "btn-primary" : "btn-outline-secondary"}`}
              onClick={() => handleTypeSwitch("id")}>By ID</button>
            <button type="button"
              className={`btn btn-sm ${searchType === "name" ? "btn-primary" : "btn-outline-secondary"}`}
              onClick={() => handleTypeSwitch("name")}>By Name</button>
          </div>

          {}
          <div className="input-group" style={{ width: 240 }}>
            <span className="input-group-text">
              {loading
                ? <span className="spinner-border spinner-border-sm"></span>
                : <i className="bi bi-search"></i>}
            </span>
            <input className="form-control"
              type="text"
              inputMode={searchType === "id" ? "numeric" : "text"}
              placeholder={searchType === "id" ? "Enter doctor ID..." : "Search by name..."}
              value={query}
              onChange={handleChange}
            />
          </div>
        </div>
      </div>

      {}
      {!query && (
        <div className="text-center text-muted py-5">
          <i className="bi bi-search fs-2 d-block mb-2"></i>
          Search by ID or name to find a doctor
        </div>
      )}

      {}
      {query && results.length === 0 && !loading && (
        <div className="text-center text-muted py-5">
          <i className="bi bi-person-slash fs-2 d-block mb-2"></i>
          No doctor found
        </div>
      )}

      {}
      {results.length > 0 && (
        <div className="table-responsive">
          <table className="table table-bordered table-hover table-striped">
            <thead className="table-dark">
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Department</th>
                <th>Availability</th>
                <th>Email</th>
              </tr>
            </thead>
            <tbody>
              {results.map((d) => (
                <tr key={d.id}>
                  <td>{d.id}</td>
                  <td>{d.name ?? "—"}</td>
                  <td>{d.department ?? "—"}</td>
                  <td>{d.availabilitySchedule ?? "—"}</td>
                  <td>{d.email ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
}
