"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  getPatientNotifications,
  getPatients,
  getSatisfactionSurveys,
  markNotificationAsSent,
  schedulePatientNotification,
  submitSatisfactionSurvey,
} from "@/lib/clinic-utils"
import type { Patient, PatientNotification, SatisfactionSurvey } from "@/lib/auth-types"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export default function KomunikasiPage() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [notifications, setNotifications] = useState<PatientNotification[]>([])
  const [surveys, setSurveys] = useState<SatisfactionSurvey[]>([])
  const [notifForm, setNotifForm] = useState<Partial<PatientNotification>>({
    patientId: "",
    patientName: "",
    channel: "whatsapp",
    message: "",
    targetAt: new Date().toISOString().split("T")[0],
  })
  const [surveyForm, setSurveyForm] = useState<Partial<SatisfactionSurvey>>({
    patientId: "",
    patientName: "",
    rating: 5,
    comments: "",
  })

  const refresh = async () => {
    const [patientData, notificationData, surveyData] = await Promise.all([
      getPatients(),
      getPatientNotifications(),
      getSatisfactionSurveys(),
    ])
    setPatients(patientData)
    setNotifications(notificationData)
    setSurveys(surveyData)
  }

  useEffect(() => {
    void refresh()
  }, [])

  const handleSchedule = async () => {
    const created = await schedulePatientNotification({
      ...notifForm,
      patientName: notifForm.patientName ?? "Pasien",
      message: notifForm.message ?? "",
    })
    setNotifications((prev) => [created, ...prev])
    setNotifForm({
      patientId: "",
      patientName: "",
      channel: "whatsapp",
      message: "",
      targetAt: new Date().toISOString().split("T")[0],
    })
  }

  const handleMarkSent = async (id: string) => {
    const updated = await markNotificationAsSent(id)
    setNotifications((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
  }

  const handleSurveySubmit = async () => {
    const created = await submitSatisfactionSurvey({
      ...surveyForm,
      patientName: surveyForm.patientName ?? "Pasien",
      rating: surveyForm.rating ?? 5,
    })
    setSurveys((prev) => [created, ...prev])
    setSurveyForm({ patientId: "", patientName: "", rating: 5, comments: "" })
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Notifikasi Pengingat</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>Pasien</Label>
              <Select
                value={notifForm.patientId}
                onValueChange={(value) => {
                  const patient = patients.find((item) => item.id === value)
                  setNotifForm({ ...notifForm, patientId: value, patientName: patient?.name ?? "" })
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih pasien" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((patient) => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.name} ({patient.noRM})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Channel</Label>
              <Select
                value={notifForm.channel}
                onValueChange={(value) => setNotifForm({ ...notifForm, channel: value as PatientNotification["channel"] })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="sms">SMS</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Pesan</Label>
              <Textarea
                rows={2}
                value={notifForm.message}
                onChange={(event) => setNotifForm({ ...notifForm, message: event.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Target Waktu</Label>
              <Input
                type="datetime-local"
                value={notifForm.targetAt}
                onChange={(event) => setNotifForm({ ...notifForm, targetAt: event.target.value })}
              />
            </div>
          </div>
          <Button onClick={handleSchedule}>Jadwalkan Pengingat</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Notifikasi</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pasien</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {notifications.map((notification) => (
                  <TableRow key={notification.id}>
                    <TableCell>{notification.patientName}</TableCell>
                    <TableCell>{notification.channel}</TableCell>
                    <TableCell>{notification.targetAt}</TableCell>
                    <TableCell>{notification.status}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={notification.status === "sent"}
                        onClick={() => void handleMarkSent(notification.id)}
                      >
                        Tandai terkirim
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Survei Kepuasan Pasien</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>Pasien</Label>
              <Select
                value={surveyForm.patientId}
                onValueChange={(value) => {
                  const patient = patients.find((item) => item.id === value)
                  setSurveyForm({ ...surveyForm, patientId: value, patientName: patient?.name ?? "" })
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih pasien" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((patient) => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.name} ({patient.noRM})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Rating</Label>
              <Input
                type="number"
                min={1}
                max={5}
                value={surveyForm.rating}
                onChange={(event) => setSurveyForm({ ...surveyForm, rating: Number(event.target.value) })}
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Komentar</Label>
            <Textarea
              rows={2}
              value={surveyForm.comments}
              onChange={(event) => setSurveyForm({ ...surveyForm, comments: event.target.value })}
            />
          </div>
          <Button onClick={handleSurveySubmit}>Kirim Survei</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Survei</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pasien</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Komentar</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {surveys.map((survey) => (
                  <TableRow key={survey.id}>
                    <TableCell>{survey.patientName}</TableCell>
                    <TableCell>{survey.rating}</TableCell>
                    <TableCell>{survey.comments ?? "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
