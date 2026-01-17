'use client'
import { useEffect, useState } from "react";

const API_URL =process.env.NEXT_PUBLIC_BACKEND_URL
export default function UsersPage() {
  const [usersByRole, setUsersByRole] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const USERS_PER_PAGE = 10;

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch(`${API_URL}/users/by-role`, {
          credentials: "include",
        });

        if (!res.ok) throw new Error("Failed to fetch users");

        const data = await res.json();
        setUsersByRole(data);
      } catch (err) {
        setError(err.message || "Error fetching users");
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  const students = usersByRole["student"] || [];
  const admins = usersByRole["admin"] || [];

  const totalPages = Math.ceil(students.length / USERS_PER_PAGE);
  const paginatedStudents = students.slice(
    (currentPage - 1) * USERS_PER_PAGE,
    currentPage * USERS_PER_PAGE
  );

  const changePage = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4 sm:px-10">
      <h1 className="text-3xl font-bold text-center text-gray-800 mb-8">
        Users By Role
      </h1>

      {loading && (
        <div className="text-center text-lg text-gray-600">Loading...</div>
      )}

      {error && (
        <div className="text-center text-red-500 font-semibold">{error}</div>
      )}

      {!loading && !error && (
        <div className="space-y-10">
          {/* Students */}
          <div>
            <h2 className="text-2xl font-semibold text-blue-700 capitalize mb-4 border-b pb-2">
              Students
            </h2>

            <div className="overflow-x-auto rounded-lg shadow bg-white">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">
                      Username
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">
                      Email
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">
                      Phone
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">
                      National ID
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">
                      Paid
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedStudents.map((user) => (
                    <tr key={user._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-800">{user.username}</td>
                      <td className="px-4 py-3 text-gray-700">{user.email}</td>
                      <td className="px-4 py-3 text-gray-700">{user.phone_number}</td>
                      <td className="px-4 py-3 text-gray-700">{user.national_id_card_number}</td>
                      <td className="px-4 py-3">
                        {user.has_paid ? "✅" : "❌"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination controls */}
            <div className="flex justify-between items-center mt-4">
              <button
                onClick={() => changePage(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 disabled:opacity-50"
              >
                ← Previous
              </button>
              <span className="text-gray-600 font-medium">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => changePage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 disabled:opacity-50"
              >
                Next →
              </button>
            </div>
          </div>

          {/* Admins */}
          <div>
            <h2 className="text-2xl font-semibold text-blue-700 capitalize mb-4 border-b pb-2">
              Admins
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {admins.map((user) => (
                <div
                  key={user._id}
                  className="bg-white p-6 rounded-2xl shadow hover:shadow-md transition-all duration-200 border"
                >
                  <h3 className="text-lg font-bold text-gray-800 mb-2">
                    {user.username}
                  </h3>
                  <p className="text-sm text-gray-600">
                    <strong>Email:</strong> {user.email}
                  </p>
                  <p className="text-sm text-gray-600">
                    <strong>Phone:</strong> {user.phone_number}
                  </p>
                  <p className="text-sm text-gray-600">
                    <strong>ID:</strong> {user.national_id_card_number}
                  </p>
                  <p className="text-sm text-gray-600">
                    <strong>Paid:</strong>{" "}
                    {user.has_paid ? "✅ Yes" : "❌ No"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
