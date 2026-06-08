import { Card } from "../components/ui/Card";

export default function DashboardPage() {
  return (
    <div className="space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">
          Admin Dashboard
        </h1>
        <p className="text-gray-500">
          Smart Lab Tracker Overview
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

        <Card className="p-5 bg-white shadow rounded-xl">
          <h2 className="text-gray-500 text-sm">Total Students</h2>
          <p className="text-2xl font-bold">120</p>
        </Card>

        <Card className="p-5 bg-white shadow rounded-xl">
          <h2 className="text-gray-500 text-sm">Chemicals</h2>
          <p className="text-2xl font-bold">45</p>
        </Card>

        <Card className="p-5 bg-white shadow rounded-xl">
          <h2 className="text-gray-500 text-sm">Active Logs</h2>
          <p className="text-2xl font-bold">18</p>
        </Card>

        <Card className="p-5 bg-white shadow rounded-xl">
          <h2 className="text-gray-500 text-sm">Alerts</h2>
          <p className="text-2xl font-bold text-red-500">3</p>
        </Card>

      </div>

      {/* Activity Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        <Card className="p-5 rounded-xl shadow">
          <h3 className="font-semibold mb-3">Recent Activity</h3>
          <p className="text-sm text-gray-500">
            • Student used HCl - 2 mins ago<br />
            • Bottle returned - 10 mins ago<br />
            • New student added - 1 hour ago
          </p>
        </Card>

        <Card className="p-5 rounded-xl shadow">
          <h3 className="font-semibold mb-3">System Status</h3>
          <p className="text-sm text-gray-500">
            ✔ Backend Connected<br />
            ✔ RFID System Active<br />
            ✔ Database Running
          </p>
        </Card>

      </div>

    </div>
  );
}