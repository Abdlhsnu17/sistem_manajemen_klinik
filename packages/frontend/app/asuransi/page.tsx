"use client"

import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  getInsuranceBridgeMembers,
  getInsuranceProfiles,
  saveInsuranceProfile,
  verifyBpjsMember,
} from "@/lib/clinic-utils"
import type { InsuranceBridgeMember, InsuranceProfile } from "@/lib/auth-types"

export default function AsuransiPage() {
  const [profiles, setProfiles] = useState<InsuranceProfile[]>([])
  const [members, setMembers] = useState<InsuranceBridgeMember[]>([])
  const [provider, setProvider] = useState<InsuranceProfile["provider"]>("bpjs")
  const [formData, setFormData] = useState<Partial<InsuranceProfile>>({
    patientId: "",
    patientName: "",
    policyNumber: "",
    planName: "",
    validUntil: "",
    rateMultiplier: 1,
  })
  const [bpjsNumber, setBpjsNumber] = useState("")
  const [verifyResult, setVerifyResult] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      const [profileData, memberData] = await Promise.all([
        getInsuranceProfiles(),
        getInsuranceBridgeMembers(),
      ])
      setProfiles(profileData)
      setMembers(memberData)
    }
    void load()
  }, [])

  const handleVerify = async () => {
    try {
      const result = await verifyBpjsMember(bpjsNumber)
      if (result.success) {
        setVerifyResult(`Peserta aktif (${result.facility})`)
      } else {
        setVerifyResult(result.message || "Tidak terverifikasi")
      }
    } catch {
      setVerifyResult("Terjadi kesalahan saat verifikasi")
    }
  }

  const handleSaveProfile = async () => {
    const payload = {
      ...formData,
      provider,
      rateMultiplier: Number(formData.rateMultiplier) || 1,
    }
    const saved = await saveInsuranceProfile(payload)
    setProfiles((prev) => [...prev.filter((item) => item.id !== saved.id), saved])
    setFormData({
      patientId: "",
      patientName: "",
      policyNumber: "",
      planName: "",
      validUntil: "",
      rateMultiplier: 1,
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Penjamin</p>
        <h1 className="text-3xl font-bold text-foreground">Asuransi dan BPJS</h1>
        <p className="text-sm text-muted-foreground">
          Kelola BPJS Kesehatan dan asuransi swasta di sini. Pembayaran tunai, transfer, dan QRIS tetap dicatat di modul Pembayaran.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Verifikasi BPJS</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Label htmlFor="bpjs-number">Nomor Peserta</Label>
            <Input
              id="bpjs-number"
              value={bpjsNumber}
              onChange={(event) => setBpjsNumber(event.target.value)}
              placeholder="000123456789"
            />
            <Button onClick={handleVerify}>Periksa Bridging</Button>
            {verifyResult ? (
              <p className="text-sm text-muted-foreground">{verifyResult}</p>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Profil Asuransi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Provider</Label>
                <Select value={provider} onValueChange={(value) => setProvider(value as InsuranceProfile["provider"])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bpjs">BPJS Kesehatan</SelectItem>
                    <SelectItem value="asuransi-swasta">Asuransi Swasta</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Rate Multiplier</Label>
                <Input
                  type="number"
                  value={formData.rateMultiplier}
                  onChange={(event) =>
                    setFormData({ ...formData, rateMultiplier: Number(event.target.value) })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Nama Pasien</Label>
                <Input
                  value={formData.patientName}
                  onChange={(event) => setFormData({ ...formData, patientName: event.target.value })}
                  placeholder="Rina Aditya"
                />
              </div>
              <div className="space-y-1">
                <Label>No RM</Label>
                <Input
                  value={formData.patientId}
                  onChange={(event) => setFormData({ ...formData, patientId: event.target.value })}
                  placeholder="patient-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>No Polis</Label>
                <Input
                  value={formData.policyNumber}
                  onChange={(event) => setFormData({ ...formData, policyNumber: event.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Nama Plan</Label>
                <Input
                  value={formData.planName}
                  onChange={(event) => setFormData({ ...formData, planName: event.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Masa Berlaku</Label>
              <Input
                type="date"
                value={formData.validUntil}
                onChange={(event) => setFormData({ ...formData, validUntil: event.target.value })}
              />
            </div>
            <Button onClick={handleSaveProfile}>Simpan Profil</Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profil Pasien Asuransi</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pasien</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Klaim</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      Belum ada profil
                    </TableCell>
                  </TableRow>
                ) : (
                  profiles.map((profile) => (
                    <TableRow key={profile.id}>
                      <TableCell>{profile.patientName}</TableCell>
                      <TableCell>{profile.provider}</TableCell>
                      <TableCell>{profile.policyNumber}</TableCell>
                      <TableCell>{profile.planName}</TableCell>
                      <TableCell>
                        <Badge className="bg-emerald-500/10 text-emerald-700">
                          {profile.rateMultiplier.toFixed(2)}x
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Peserta Bridging (BPJS)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>No Peserta</TableHead>
                  <TableHead>Faskes</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Terakhir Klaim</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      Belum ada data bridging
                    </TableCell>
                  </TableRow>
                ) : (
                  members.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>{member.name}</TableCell>
                      <TableCell>{member.participantNumber}</TableCell>
                      <TableCell>{member.facility}</TableCell>
                      <TableCell>
                        <Badge
                          className={
                            member.status === "aktif"
                              ? "bg-emerald-500/10 text-emerald-700"
                              : "bg-red-500/10 text-red-700"
                          }
                        >
                          {member.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{member.lastClaimDate}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
