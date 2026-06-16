// import axios from "axios";
// import { useEffect, useState } from "react";
// import { Link } from "react-router-dom";
// import { toast } from "react-toastify";

// export default function DisplayDoctors() {

//   const [doctors, setDoctors] = useState([]);
//   const [search, setSearch] = useState("");

//   useEffect(() => {
//     axios
//       .get("http://localhost:9002/api/doctor/getAll", {
//         headers: {
//           Authorization: "Bearer " + localStorage.getItem("token"),
//         },
//       })
//       .then((res) => {
//         setDoctors(res.data);
//       })
//       .catch((err) => {
//         toast.error(err.message);
//       });
//   }, []);

//   // Search filter
//   const filteredDoctors = doctors.filter((d) =>
//     d.name.toLowerCase().includes(search.toLowerCase()) ||
//     d.department.toLowerCase().includes(search.toLowerCase())
//   );

//   return (
//     <div>

//       {/* Header + Search */}
//       <div className="d-flex justify-content-between align-items-center mb-3">

//         <h2 className="mb-0">All Doctors</h2>

//         <div className="d-flex">
//           <input
//             type="text"
//             className="form-control me-2"
//             placeholder="Search by name / department..."
//             value={search}
//             onChange={(e) => setSearch(e.target.value)}
//             style={{ width: "250px" }}
//           />

//           <button className="btn btn-primary">
//             <i className="bi bi-search"></i>
//           </button>
//         </div>

//       </div>

//       {filteredDoctors.length === 0 ? (
//         <p className="text-danger">No doctors found</p>
//       ) : (

//         <div className="table-responsive">

//           <table className="table table-bordered table-hover table-striped">

//             <thead className="table-dark">
//               <tr>
//                 <th>ID</th>
//                 <th>Name</th>
//                 <th>Department</th>
//                 <th>Availability</th>
//                 <th>Update</th>
//                 <th>Delete</th>
//               </tr>
//             </thead>

//             <tbody>
//               {filteredDoctors.map((d) => (
//                 <tr key={d.id}>
//                   <td>{d.id}</td>
//                   <td>{d.name}</td>
//                   <td>{d.department}</td>
//                   <td>{d.availabilitySchedule}</td>

//                   <td className="text-center">
//                     <Link
//                       className="btn btn-warning btn-sm"
//                       to={`/doctor/update/${d.id}`}
//                     >
//                       Update
//                     </Link>
//                   </td>

//                   <td className="text-center">
//                     <Link
//                       className="btn btn-danger btn-sm"
//                       to={`/doctor/delete/${d.id}`}
//                     >
//                       Delete
//                     </Link>
//                   </td>

//                 </tr>
//               ))}
//             </tbody>

//           </table>

//         </div>

//       )}

//     </div>
//   );
// }

import axios from "axios";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";

const PAGE_SIZE = 10;

export default function DisplayDoctors() {

  const [doctors,  setDoctors]  = useState([]);
  const [search,   setSearch]   = useState("");
  const [page,     setPage]     = useState(1);

  const role = localStorage.getItem("role");

  useEffect(() => {
    axios.get("http://localhost:9002/api/doctor/getAll", {
      headers: { Authorization: "Bearer " + localStorage.getItem("token") },
    })
      .then(res => setDoctors(res.data))
      .catch(err => toast.error(err.message));
  }, []);

  // Search by name or department
  const filtered = doctors.filter(d =>
    d.name?.toLowerCase().includes(search.toLowerCase()) ||
    d.department?.toLowerCase().includes(search.toLowerCase())
  );

  // Pagination — slice filtered list into pages
  const totalPages  = Math.ceil(filtered.length / PAGE_SIZE);
  const currentRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Reset to page 1 when search changes
  function handleSearch(e) {
    setSearch(e.target.value);
    setPage(1);
  }

  return (
    <div>

      {/* Header + Search */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="mb-0">Doctor Directory</h5>
        <div className="d-flex gap-2">
          <input
            type="text"
            className="form-control"
            style={{ width: 250 }}
            placeholder="Search by name / department..."
            value={search}
            onChange={handleSearch}
          />
          <button className="btn btn-primary">
            <i className="bi bi-search"></i>
          </button>
        </div>
      </div>

      {/* Table */}
      {currentRows.length === 0 ? (
        <p className="text-muted">No doctors found.</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-bordered table-hover table-striped">
            <thead className="table-dark">
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Department</th>
                <th>Availability</th>
                {/* Update and Delete only visible to ADMIN */}
                {role === "ADMIN" && <th>Update</th>}
                {role === "ADMIN" && <th>Delete</th>}
              </tr>
            </thead>
            <tbody>
              {currentRows.map(d => (
                <tr key={d.id}>
                  <td>{d.id}</td>
                  <td>{d.name}</td>
                  <td>{d.department}</td>
                  <td>{d.availabilitySchedule}</td>
                  {role === "ADMIN" && (
                    <td className="text-center">
                      <Link className="btn btn-warning btn-sm" to={`/doctor/update/${d.id}`}>
                        Update
                      </Link>
                    </td>
                  )}
                  {role === "ADMIN" && (
                    <td className="text-center">
                      <Link className="btn btn-danger btn-sm" to={`/doctor/delete/${d.id}`}>
                        Delete
                      </Link>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination — Prev / Page info / Next */}
      {totalPages > 1 && (
        <div className="d-flex justify-content-between align-items-center mt-3">
          <button
            className="btn btn-secondary"
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}>
            Prev
          </button>

          <span className="text-muted">Page {page} of {totalPages}</span>

          <button
            className="btn btn-secondary"
            disabled={page === totalPages}
            onClick={() => setPage(p => p + 1)}>
            Next
          </button>
        </div>
      )}

    </div>
  );
}