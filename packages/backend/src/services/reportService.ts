import { CollectionService } from "./collectionService"
import type { Doctor, Service } from "../types"

type VisitCounts = {
  daily: number
  monthly: number
  yearly: number
  monthlyTrend: { label: string; count: number }[]
}

type MorbidityEntry = {
  diagnosis: string
  occurrences: number
}

type FinancialSummary = {
  totalRevenue: number
  byDoctor: { doctorId: string; doctorName: string; revenue: number }[]
  byService: { serviceId: string; serviceName: string; revenue: number }[]
  byMethod: { method: string; revenue: number }[]
}

export class ReportService {
  static async getMorbidity(top = 10): Promise<MorbidityEntry[]> {
    const records = await CollectionService.list("medicalRecords")
    const counter: Record<string, number> = {}
    records.forEach((record) => {
      const diagnosis = record.diagnosis || "Belum terdiagnosis"
      counter[diagnosis] = (counter[diagnosis] ?? 0) + 1
    })

    return Object.entries(counter)
      .sort((a, b) => b[1] - a[1])
      .slice(0, top)
      .map(([diagnosis, occurrences]) => ({ diagnosis, occurrences }))
  }

  static async getVisits(): Promise<VisitCounts> {
    const appointments = await CollectionService.list("appointments")
    const today = new Date()
    const dayString = today.toISOString().split("T")[0]
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
    const yearStart = new Date(today.getFullYear(), 0, 1)

    const daily = appointments.filter((appt) => appt.date === dayString).length
    const monthly = appointments.filter((appt) => new Date(appt.date) >= monthStart).length
    const yearly = appointments.filter((appt) => new Date(appt.date) >= yearStart).length

    const monthlyTrend = Array.from({ length: 6 }, (_, offset) => {
      const month = new Date(today.getFullYear(), today.getMonth() - offset, 1)
      const label = month.toLocaleString("id-ID", { month: "short", year: "numeric" })
      const count = appointments.filter((appt) => {
        const apptDate = new Date(appt.date)
        return (
          apptDate.getFullYear() === month.getFullYear() &&
          apptDate.getMonth() === month.getMonth()
        )
      }).length
      return { label, count }
    }).reverse()

    return {
      daily,
      monthly,
      yearly,
      monthlyTrend,
    }
  }

  static async getFinancials(): Promise<FinancialSummary> {
    const payments = await CollectionService.list("payments")
    const records = await CollectionService.list("medicalRecords")
    const appointments = await CollectionService.list("appointments")
    const doctors = await CollectionService.list("doctors")
    const services = await CollectionService.list("services")

    const totalRevenue = payments.reduce((sum, payment) => sum + payment.amount, 0)

    const byDoctor = doctors.map((doctor) => {
      const doctorAppointments = appointments.filter((appt) => appt.doctorId === doctor.id)
      const revenue = doctorAppointments.reduce((sum, appt) => {
        const record = records.find((r) => r.appointmentId === appt.id)
        const payment = record ? payments.find((p) => p.medicalRecordId === record.id) : null
        return sum + (payment?.amount ?? 0)
      }, 0)
      return { doctorId: doctor.id, doctorName: doctor.name, revenue }
    })

    const serviceRevenueMap: Record<string, number> = {}
    appointments.forEach((appointment) => {
      const record = records.find((r) => r.appointmentId === appointment.id)
      const payment = record ? payments.find((p) => p.medicalRecordId === record.id) : null
      const share = payment ? payment.amount / (appointment.serviceIds.length || 1) : 0
      appointment.serviceIds.forEach((serviceId) => {
        serviceRevenueMap[serviceId] = (serviceRevenueMap[serviceId] ?? 0) + share
      })
    })

    const byService = services.map((service) => {
      const revenue = serviceRevenueMap[service.id] ?? 0
      return { serviceId: service.id, serviceName: service.name, revenue }
    })

    const methodMap: Record<string, number> = {}
    payments.forEach((payment) => {
      methodMap[payment.method] = (methodMap[payment.method] ?? 0) + payment.amount
    })

    const byMethod = Object.entries(methodMap).map(([method, revenue]) => ({
      method,
      revenue,
    }))

    return {
      totalRevenue,
      byDoctor,
      byService,
      byMethod,
    }
  }
}
