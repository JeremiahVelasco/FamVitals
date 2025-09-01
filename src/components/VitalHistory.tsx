"use client";

import { useState, useEffect } from "react";
import { Family, VitalWithRecorder, VitalType } from "@/lib/types";
import {
  Calendar,
  Filter,
  Activity,
  Heart,
  Scale,
  Thermometer,
  Droplets,
  Wind,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { format } from "date-fns";

interface VitalHistoryProps {
  userId: string;
}

const VITAL_ICONS = {
  blood_pressure: Heart,
  heart_rate: Activity,
  weight: Scale,
  temperature: Thermometer,
  blood_glucose: Droplets,
  oxygen_saturation: Wind,
  custom: Activity,
};

export default function VitalHistory({ userId }: VitalHistoryProps) {
  const [families, setFamilies] = useState<Family[]>([]);
  const [selectedFamily, setSelectedFamily] = useState<string>("");
  const [vitals, setVitals] = useState<VitalWithRecorder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedVital, setExpandedVital] = useState<string | null>(null);

  // Filter states
  const [vitalTypeFilter, setVitalTypeFilter] = useState<VitalType | "all">(
    "all"
  );
  const [dateFilter, setDateFilter] = useState<"7d" | "30d" | "90d" | "all">(
    "30d"
  );

  useEffect(() => {
    fetchFamilies();
  }, []);

  useEffect(() => {
    if (selectedFamily) {
      fetchVitals(selectedFamily);
    }
  }, [selectedFamily, vitalTypeFilter, dateFilter]);

  const fetchFamilies = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/families");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch families");
      }

      setFamilies(data.families || []);
      if (data.families && data.families.length > 0 && !selectedFamily) {
        setSelectedFamily(data.families[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch families");
    } finally {
      setLoading(false);
    }
  };

  const fetchVitals = async (familyId: string) => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (vitalTypeFilter !== "all") {
        params.set("type", vitalTypeFilter);
      }
      if (dateFilter !== "all") {
        const days = parseInt(dateFilter);
        const fromDate = new Date();
        fromDate.setDate(fromDate.getDate() - days);
        params.set("from", fromDate.toISOString());
      }

      const response = await fetch(
        `/api/vitals/family/${familyId}?${params.toString()}`
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch vitals");
      }

      setVitals(data.vitals || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch vitals");
      setVitals([]);
    } finally {
      setLoading(false);
    }
  };

  const formatVitalValue = (vital: VitalWithRecorder) => {
    if (vital.vital_type === "blood_pressure" && vital.value_json) {
      return `${vital.value_json.systolic}/${vital.value_json.diastolic} ${vital.unit}`;
    }
    return `${vital.value_numeric} ${vital.unit}`;
  };

  const getVitalTypeLabel = (type: VitalType) => {
    return type.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  if (loading && families.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (families.length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <div className="text-center">
          <Activity className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            No families found
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Create a family first to view health history.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Family Selection */}
          <div>
            <label
              htmlFor="family-select"
              className="block text-sm font-medium text-gray-700"
            >
              Family
            </label>
            <select
              id="family-select"
              value={selectedFamily}
              onChange={(e) => setSelectedFamily(e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              {families.map((family) => (
                <option key={family.id} value={family.id}>
                  {family.name}
                </option>
              ))}
            </select>
          </div>

          {/* Vital Type Filter */}
          <div>
            <label
              htmlFor="vital-type-filter"
              className="block text-sm font-medium text-gray-700"
            >
              Vital Type
            </label>
            <select
              id="vital-type-filter"
              value={vitalTypeFilter}
              onChange={(e) =>
                setVitalTypeFilter(e.target.value as VitalType | "all")
              }
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="all">All Types</option>
              <option value="blood_pressure">Blood Pressure</option>
              <option value="heart_rate">Heart Rate</option>
              <option value="weight">Weight</option>
              <option value="temperature">Temperature</option>
              <option value="blood_glucose">Blood Glucose</option>
              <option value="oxygen_saturation">Oxygen Saturation</option>
            </select>
          </div>

          {/* Date Filter */}
          <div>
            <label
              htmlFor="date-filter"
              className="block text-sm font-medium text-gray-700"
            >
              Time Period
            </label>
            <select
              id="date-filter"
              value={dateFilter}
              onChange={(e) =>
                setDateFilter(e.target.value as "7d" | "30d" | "90d" | "all")
              }
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="all">All Time</option>
            </select>
          </div>
        </div>
      </div>

      {/* Vitals List */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Health History
            {vitals.length > 0 && (
              <span className="ml-2 text-sm font-normal text-gray-500">
                ({vitals.length} record{vitals.length !== 1 ? "s" : ""})
              </span>
            )}
          </h3>

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <div className="text-red-600 mb-2">{error}</div>
              <button
                onClick={() => selectedFamily && fetchVitals(selectedFamily)}
                className="text-blue-600 hover:text-blue-500 font-medium"
              >
                Try again
              </button>
            </div>
          ) : vitals.length === 0 ? (
            <div className="text-center py-8">
              <Activity className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                No vitals found
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {vitalTypeFilter !== "all" || dateFilter !== "all"
                  ? "Try adjusting your filters or log some vitals first."
                  : "Log your first vital to see it here."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {vitals.map((vital) => {
                const Icon = VITAL_ICONS[vital.vital_type] || Activity;
                const isExpanded = expandedVital === vital.id;

                return (
                  <div
                    key={vital.id}
                    className="border border-gray-200 rounded-lg"
                  >
                    <div
                      className="p-4 cursor-pointer hover:bg-gray-50"
                      onClick={() =>
                        setExpandedVital(isExpanded ? null : vital.id)
                      }
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Icon className="h-6 w-6 text-blue-600" />
                          <div>
                            <div className="flex items-center space-x-2">
                              <h4 className="text-sm font-medium text-gray-900">
                                {getVitalTypeLabel(vital.vital_type)}
                              </h4>
                              <span className="text-lg font-semibold text-blue-600">
                                {formatVitalValue(vital)}
                              </span>
                            </div>
                            <p className="text-sm text-gray-500">
                              {format(
                                new Date(vital.recorded_at),
                                "MMM d, yyyy 'at' h:mm a"
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-gray-400">
                            by {vital.recorder?.full_name || "Unknown"}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-gray-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-gray-400" />
                          )}
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-gray-200 px-4 py-3 bg-gray-50">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="font-medium text-gray-700">
                              Recorded by:
                            </span>
                            <span className="ml-2 text-gray-900">
                              {vital.recorder?.full_name || "Unknown"}
                            </span>
                          </div>
                          <div>
                            <span className="font-medium text-gray-700">
                              Date & Time:
                            </span>
                            <span className="ml-2 text-gray-900">
                              {format(
                                new Date(vital.recorded_at),
                                "EEEE, MMMM d, yyyy 'at' h:mm a"
                              )}
                            </span>
                          </div>
                          {vital.notes && (
                            <div className="md:col-span-2">
                              <span className="font-medium text-gray-700">
                                Notes:
                              </span>
                              <p className="mt-1 text-gray-900 whitespace-pre-wrap">
                                {vital.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
