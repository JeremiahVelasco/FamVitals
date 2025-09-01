"use client";

import { useState, useEffect } from "react";
import { createSupabaseClient } from "@/lib/supabase";
import {
  Family,
  VitalType,
  VitalFormData,
  BloodPressureValue,
} from "@/lib/types";
import {
  Heart,
  Activity,
  Scale,
  Thermometer,
  Droplets,
  Wind,
} from "lucide-react";

interface VitalFormProps {
  userId: string;
}

const VITAL_TYPES = [
  {
    id: "blood_pressure" as VitalType,
    label: "Blood Pressure",
    icon: Heart,
    unit: "mmHg",
    hasMultipleValues: true,
  },
  {
    id: "heart_rate" as VitalType,
    label: "Heart Rate",
    icon: Activity,
    unit: "BPM",
    hasMultipleValues: false,
  },
  {
    id: "weight" as VitalType,
    label: "Weight",
    icon: Scale,
    unit: "lbs",
    hasMultipleValues: false,
  },
  {
    id: "temperature" as VitalType,
    label: "Temperature",
    icon: Thermometer,
    unit: "°F",
    hasMultipleValues: false,
  },
  {
    id: "blood_glucose" as VitalType,
    label: "Blood Glucose",
    icon: Droplets,
    unit: "mg/dL",
    hasMultipleValues: false,
  },
  {
    id: "oxygen_saturation" as VitalType,
    label: "Oxygen Saturation",
    icon: Wind,
    unit: "%",
    hasMultipleValues: false,
  },
];

export default function VitalForm({ userId }: VitalFormProps) {
  const [families, setFamilies] = useState<Family[]>([]);
  const [selectedFamily, setSelectedFamily] = useState<string>("");
  const [selectedVitalType, setSelectedVitalType] =
    useState<VitalType>("blood_pressure");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form data - separate state for each vital type
  const [heartRate, setHeartRate] = useState<string>("");
  const [weight, setWeight] = useState<string>("");
  const [temperature, setTemperature] = useState<string>("");
  const [bloodGlucose, setBloodGlucose] = useState<string>("");
  const [oxygenSaturation, setOxygenSaturation] = useState<string>("");
  const [systolic, setSystolic] = useState<string>("");
  const [diastolic, setDiastolic] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const supabase = createSupabaseClient();

  // Helper functions to get and set values for the current vital type
  const getCurrentValue = (): string => {
    switch (selectedVitalType) {
      case "heart_rate":
        return heartRate;
      case "weight":
        return weight;
      case "temperature":
        return temperature;
      case "blood_glucose":
        return bloodGlucose;
      case "oxygen_saturation":
        return oxygenSaturation;
      default:
        return "";
    }
  };

  const setCurrentValue = (value: string): void => {
    switch (selectedVitalType) {
      case "heart_rate":
        setHeartRate(value);
        break;
      case "weight":
        setWeight(value);
        break;
      case "temperature":
        setTemperature(value);
        break;
      case "blood_glucose":
        setBloodGlucose(value);
        break;
      case "oxygen_saturation":
        setOxygenSaturation(value);
        break;
    }
  };

  useEffect(() => {
    fetchFamilies();
  }, []);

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
      if (data.families && data.families.length > 0) {
        setSelectedFamily(data.families[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch families");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      if (!selectedFamily) {
        throw new Error("Please select a family");
      }

      const selectedVital = VITAL_TYPES.find((v) => v.id === selectedVitalType);
      if (!selectedVital) {
        throw new Error("Invalid vital type selected");
      }

      let vitalData: VitalFormData;

      if (selectedVitalType === "blood_pressure") {
        if (!systolic || !diastolic) {
          throw new Error(
            "Both systolic and diastolic values are required for blood pressure"
          );
        }

        const systolicNum = parseInt(systolic);
        const diastolicNum = parseInt(diastolic);

        if (isNaN(systolicNum) || isNaN(diastolicNum)) {
          throw new Error("Blood pressure values must be numbers");
        }

        vitalData = {
          vital_type: selectedVitalType,
          value_json: {
            systolic: systolicNum,
            diastolic: diastolicNum,
          } as BloodPressureValue,
          unit: selectedVital.unit,
          notes: notes.trim() || undefined,
        };
      } else {
        const currentValue = getCurrentValue();
        if (!currentValue) {
          throw new Error(`${selectedVital.label} value is required`);
        }

        const value = parseFloat(currentValue);
        if (isNaN(value)) {
          throw new Error(`${selectedVital.label} must be a valid number`);
        }

        vitalData = {
          vital_type: selectedVitalType,
          value_numeric: value,
          unit: selectedVital.unit,
          notes: notes.trim() || undefined,
        };
      }

      const response = await fetch("/api/vitals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          family_id: selectedFamily,
          ...vitalData,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to log vital");
      }

      setSuccess(
        "Vital logged successfully! Family members have been notified."
      );

      // Reset form - clear all vital type values
      setHeartRate("");
      setWeight("");
      setTemperature("");
      setBloodGlucose("");
      setOxygenSaturation("");
      setSystolic("");
      setDiastolic("");
      setNotes("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to log vital");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedVital = VITAL_TYPES.find((v) => v.id === selectedVitalType);

  if (loading) {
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
          <Heart className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            No families found
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            You need to create a family before logging vitals.
          </p>
          <div className="mt-6">
            <a
              href="/family"
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
            >
              Create Family
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow rounded-lg">
      <div className="px-4 py-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Family Selection */}
          <div>
            <label
              htmlFor="family"
              className="block text-sm font-medium text-gray-700"
            >
              Family
            </label>
            <select
              id="family"
              value={selectedFamily}
              onChange={(e) => setSelectedFamily(e.target.value)}
              className="mt-1 text-black block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              required
            >
              {families.map((family) => (
                <option key={family.id} value={family.id}>
                  {family.name}
                </option>
              ))}
            </select>
          </div>

          {/* Vital Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Vital Type
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {VITAL_TYPES.map((vital) => {
                const Icon = vital.icon;
                return (
                  <label
                    key={vital.id}
                    className={`relative flex cursor-pointer rounded-lg border p-4 focus:outline-none ${
                      selectedVitalType === vital.id
                        ? "border-blue-500 ring-2 ring-blue-500 bg-blue-50"
                        : "border-gray-300 hover:border-gray-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="vitalType"
                      value={vital.id}
                      checked={selectedVitalType === vital.id}
                      onChange={(e) =>
                        setSelectedVitalType(e.target.value as VitalType)
                      }
                      className="sr-only"
                    />
                    <div className="flex items-center">
                      <Icon
                        className={`h-6 w-6 mr-3 ${
                          selectedVitalType === vital.id
                            ? "text-blue-600"
                            : "text-gray-400"
                        }`}
                      />
                      <div>
                        <div
                          className={`text-sm font-medium ${
                            selectedVitalType === vital.id
                              ? "text-blue-900"
                              : "text-gray-900"
                          }`}
                        >
                          {vital.label}
                        </div>
                        <div
                          className={`text-xs ${
                            selectedVitalType === vital.id
                              ? "text-blue-700"
                              : "text-gray-500"
                          }`}
                        >
                          ({vital.unit})
                        </div>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Value Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {selectedVital?.label} Value
            </label>

            {selectedVitalType === "blood_pressure" ? (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="systolic"
                    className="block text-xs font-medium text-gray-600"
                  >
                    Systolic
                  </label>
                  <input
                    type="number"
                    id="systolic"
                    value={systolic}
                    onChange={(e) => setSystolic(e.target.value)}
                    placeholder="120"
                    className="mt-1 block w-full text-black border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    required
                    min="40"
                    max="300"
                  />
                </div>
                <div>
                  <label
                    htmlFor="diastolic"
                    className="block text-xs font-medium text-gray-600"
                  >
                    Diastolic
                  </label>
                  <input
                    type="number"
                    id="diastolic"
                    value={diastolic}
                    onChange={(e) => setDiastolic(e.target.value)}
                    placeholder="80"
                    className="mt-1 block w-full text-black border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    required
                    min="20"
                    max="200"
                  />
                </div>
              </div>
            ) : (
              <div className="relative">
                <input
                  type="number"
                  value={getCurrentValue()}
                  onChange={(e) => setCurrentValue(e.target.value)}
                  placeholder={`Enter ${selectedVital?.label.toLowerCase()}`}
                  className="block w-full text-black border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm pr-16"
                  required
                  step={selectedVitalType === "weight" ? "0.1" : "1"}
                  min="0"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <span className="text-gray-500 sm:text-sm">
                    {selectedVital?.unit}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="notes"
              className="block text-sm font-medium text-gray-700"
            >
              Notes (optional)
            </label>
            <textarea
              id="notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional notes or observations..."
              className="mt-1 block w-full text-black border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              maxLength={500}
            />
            <p className="mt-1 text-sm text-gray-500">
              {notes.length}/500 characters
            </p>
          </div>

          {/* Error and Success Messages */}
          {error && (
            <div className="rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          {success && (
            <div className="rounded-md bg-green-50 p-4">
              <div className="text-sm text-green-700">{success}</div>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "Logging..." : "Log Vital & Notify Family"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
