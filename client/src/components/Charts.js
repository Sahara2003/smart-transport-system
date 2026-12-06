// client/src/components/Charts.js
import { LineChart, Line, BarChart, Bar, PieChart, Pie, XAxis, YAxis, Tooltip, Legend } from 'recharts';

const BusUsageChart = ({ data }) => (
  <LineChart width={500} height={300} data={data}>
    <XAxis dataKey="time" />
    <YAxis />
    <Tooltip />
    <Legend />
    <Line type="monotone" dataKey="passengers" stroke="#1a8a3f" />
    <Line type="monotone" dataKey="buses" stroke="#3b82f6" />
  </LineChart>
);