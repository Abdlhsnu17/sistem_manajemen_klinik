"use client"

import React from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import type { User } from "@/lib/auth-types";
import {
    createUser,
    deleteUser,
    fetchUsers,
    getCurrentUser,
    hasAdminAccess,
    RegisterPayload,
    updateUser,
} from "@/lib/auth-utils";
import {
    Activity,
    Bandage,
    Edit,
    Plus,
    Search,
    Shield,
    Stethoscope,
    Trash2,
    UserCog,
    Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
 
const ROLE_DETAILS: Record<User["role"], { label: string; className: string }> = {
  "super-admin": { label: "Super Admin", className: "bg-red-700 text-white" },
  admin: { label: "Administrator", className: "bg-destructive text-destructive-foreground" },
  "admin-ruangan": { label: "Admin Ruangan", className: "bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-300" },
  dokter: { label: "Dokter", className: "bg-primary text-primary-foreground" },
  perawat: { label: "Perawat", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300" },
  bidan: { label: "Bidan", className: "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/50 dark:text-fuchsia-300" },
  apoteker: { label: "Apoteker", className: "bg-chart-4 text-foreground" },
  "analis-lab": { label: "Analis Lab", className: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-300" },
  resepsionis: { label: "Resepsionis", className: "bg-chart-2 text-foreground" },
  pasien: { label: "Pasien", className: "border border-border bg-transparent text-foreground" },
};
 
const EDITABLE_ROLES = (Object.keys(ROLE_DETAILS) as User["role"][]).filter(
  (role) => role !== "super-admin" && role !== "pasien"
);

export default function PenggunaPage() {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [formData, setFormData] = useState({
    username: "",
    name: "",
    email: "",
    password: "",
    role: "resepsionis" as User["role"],
  })
  const [isLoadingUsers, setIsLoadingUsers] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loadError, setLoadError] = useState("")
  const [formError, setFormError] = useState("")
  const currentUser = getCurrentUser()

  const loadUsers = useCallback(async () => {
    setLoadError("")
    setIsLoadingUsers(true)
    try {
      const data = await fetchUsers()
      setUsers(data)
    } catch (error) {
      console.error("[pengguna] load users failed", error)
      setLoadError(error instanceof Error ? error.message : "Gagal memuat daftar pengguna.")
    } finally {
      setIsLoadingUsers(false)
    }
  }, [])

  useEffect(() => {
    if (!hasAdminAccess(currentUser)) {
      router.push("/dashboard")
    }
  }, [router, currentUser])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError("")

    if (!formData.role) {
      setFormError("Silakan pilih peran pengguna.")
      return
    }

    if (!editingUser && !formData.password) {
      setFormError("Password dibutuhkan untuk akun baru.")
      return
    }

    setIsSubmitting(true)
    const payload = {
      username: formData.username,
      name: formData.name,
      email: formData.email,
      role: formData.role,
      ...(formData.password ? { password: formData.password } : {}),
    }

    try {
      if (editingUser) {
        await updateUser(editingUser.id, payload)
      } else {
        await createUser(payload as RegisterPayload)
      }
      resetForm()
      await loadUsers()
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Gagal menyimpan pengguna. Coba lagi."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormData({
      username: "",
      name: "",
      email: "",
      password: "",
      role: "resepsionis",
    })
    setEditingUser(null)
    setFormError("")
    setIsDialogOpen(false)
  }

  const handleEdit = (user: User) => {
    setEditingUser(user)
    setFormData({
      username: user.username,
      name: user.name,
      email: user.email,
      password: "",
      role: user.role,
    })
    setFormError("")
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (id === currentUser?.id) {
      alert("Tidak dapat menghapus akun yang sedang digunakan")
      return
    }
    if (!confirm("Apakah Anda yakin ingin menghapus pengguna ini?")) {
      return
    }

    try {
      await deleteUser(id)
      await loadUsers()
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Gagal menghapus pengguna."
      )
    }
  }

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const countByRoles = (roles: User["role"][]) =>
    users.filter((user) => roles.includes(user.role)).length

  type StatCard = {
    title: string
    icon: typeof Users
    value: number
  }

  const stats: StatCard[] = [
    {
      title: "Total Pengguna",
      icon: Users,
      value: users.length,
    },
    {
      title: "Administrator",
      icon: Shield,
      value: countByRoles(["admin"]),
    },
    {
      title: "Admin Ruangan",
      icon: UserCog,
      value: countByRoles(["admin-ruangan"]),
    },
    {
      title: "Dokter",
      icon: Stethoscope,
      value: countByRoles(["dokter"]),
    },
    {
      title: "Perawat",
      icon: Bandage,
      value: countByRoles(["perawat"]),
    },
    {
      title: "Bidan",
      icon: Activity,
      value: countByRoles(["bidan"]),
    },
    {
      title: "Resepsionis",
      icon: Users,
      value: countByRoles(["resepsionis"]),
    },
    {
      title: "Apoteker",
      icon: Users,
      value: countByRoles(["apoteker"]),
    },
    {
      title: "Analis Lab",
      icon: Search,
      value: countByRoles(["analis-lab"]),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Kelola Pengguna</h1>
          <p className="text-muted-foreground text-sm">
            Kelola akun pengguna sistem
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="w-4 h-4 mr-2" />
              Tambah Pengguna
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {editingUser ? "Edit Pengguna" : "Tambah Pengguna Baru"}
              </DialogTitle>
              <DialogDescription>
                {editingUser
                  ? "Perbarui informasi pengguna"
                  : "Isi formulir untuk menambahkan pengguna baru"}
              </DialogDescription>
            </DialogHeader>
            {formError && (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username *</Label>
                <Input
                  id="username"
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                  required
                  disabled={!!editingUser}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Nama Lengkap *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">
                  Password {editingUser ? "(kosongkan jika tidak diubah)" : "*"}
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  required={!editingUser}
                />
              </div>

              <div className="space-y-2">
                <Label>Role *</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) =>
                    setFormData({ ...formData, role: value as User["role"] })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EDITABLE_ROLES.map((role) => (
                      <SelectItem key={role} value={role}>
                        {ROLE_DETAILS[role].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={resetForm} disabled={isSubmitting}>
                  Batal
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {editingUser ? "Simpan Perubahan" : "Tambah Pengguna"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loadError && (
        <Alert variant="destructive">
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search and Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1">
              <CardTitle className="text-base">Daftar Pengguna</CardTitle>
              <CardDescription>
                Cari berdasarkan nama, username, atau email
              </CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Cari pengguna..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead className="hidden md:table-cell">Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      {searchTerm
                        ? "Tidak ada pengguna yang sesuai dengan pencarian"
                        : "Belum ada data pengguna"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {user.name}
                          {user.id === currentUser?.id && (
                            <Badge variant="outline" className="text-xs">
                              Anda
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{user.username}</TableCell>
                      <TableCell className="hidden md:table-cell">{user.email}</TableCell>
                      <TableCell>
                        <Badge className={ROLE_DETAILS[user.role]?.className ?? ""}>
                          {ROLE_DETAILS[user.role]?.label ?? user.role}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(user)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(user.id)}
                            disabled={user.id === currentUser?.id}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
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
