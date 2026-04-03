"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Textarea } from "@/components/ui/textarea"
import {
  Pill,
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  AlertTriangle,
  Package,
  TrendingDown,
  XCircle,
} from "lucide-react"
import { isAuthenticated, hasRole } from "@/lib/auth-utils"
import { getMedicines, createMedicine, updateMedicine, deleteMedicine, generateMedicineCode, formatCurrency, updateMedicineStatus } from "@/lib/clinic-utils"
import type { Medicine } from "@/lib/auth-types"

const initialFormData: Omit<Medicine, "id" | "createdAt" | "updatedAt" | "status"> = {
  code: "",
  name: "",
  genericName: "",
  category: "Obat Bebas",
  form: "Tablet",
  unit: "",
  stock: 0,
  minStock: 10,
  price: 0,
  manufacturer: "",
  expiryDate: "",
  description: "",
}

export default function ObatPage() {
  const router = useRouter()
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null)
  const [deletingMedicine, setDeletingMedicine] = useState<Medicine | null>(null)
  const [formData, setFormData] = useState(initialFormData)

  const loadMedicines = useCallback(async () => {
    try {
      const data = await getMedicines()
      setMedicines(data)
    } catch (error) {
      console.error("Failed to load medicines", error)
    }
  }, [])

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login")
      return
    }
    if (!hasRole(["admin", "apoteker"])) {
      router.push("/dashboard")
      return
    }
    void loadMedicines()
  }, [router, loadMedicines])

  const filteredMedicines = medicines.filter((medicine) => {
    const matchesSearch =
      medicine.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      medicine.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      medicine.genericName.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = categoryFilter === "all" || medicine.category === categoryFilter
    const matchesStatus = statusFilter === "all" || medicine.status === statusFilter
    return matchesSearch && matchesCategory && matchesStatus
  })

  const stats = {
    total: medicines.length,
    available: medicines.filter((m) => m.status === "Tersedia").length,
    lowStock: medicines.filter((m) => m.status === "Stok Rendah").length,
    outOfStock: medicines.filter((m) => m.status === "Habis").length,
  }

  const handleOpenDialog = async (medicine?: Medicine) => {
    if (medicine) {
      setEditingMedicine(medicine)
      setFormData({
        code: medicine.code,
        name: medicine.name,
        genericName: medicine.genericName,
        category: medicine.category,
        form: medicine.form,
        unit: medicine.unit,
        stock: medicine.stock,
        minStock: medicine.minStock,
        price: medicine.price,
        manufacturer: medicine.manufacturer,
        expiryDate: medicine.expiryDate,
        description: medicine.description || "",
      })
    } else {
      setEditingMedicine(null)
      setFormData({
        ...initialFormData,
        code: await generateMedicineCode(),
      })
    }
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    if (editingMedicine) {
      const status = updateMedicineStatus({
        ...editingMedicine,
        ...formData,
      } as Medicine)
      const updated = await updateMedicine(editingMedicine.id, {
        ...formData,
        status,
      })
      setMedicines((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m))
      )
    } else {
      const status = updateMedicineStatus(formData as Medicine)
      const created = await createMedicine({
        ...formData,
        status,
      })
      setMedicines((prev) => [...prev, created])
    }

    setIsDialogOpen(false)
    setFormData(initialFormData)
  }

  const handleDelete = async () => {
    if (!deletingMedicine) return
    await deleteMedicine(deletingMedicine.id)
    setMedicines((prev) => prev.filter((m) => m.id !== deletingMedicine.id))
    setIsDeleteDialogOpen(false)
    setDeletingMedicine(null)
  }

  const getStatusBadge = (status: Medicine["status"]) => {
    switch (status) {
      case "Tersedia":
        return <Badge className="bg-accent/20 text-accent border-accent/30">Tersedia</Badge>
      case "Stok Rendah":
        return <Badge className="bg-yellow-500/20 text-yellow-600 border-yellow-500/30">Stok Rendah</Badge>
      case "Habis":
        return <Badge variant="destructive">Habis</Badge>
      default:
        return null
    }
  }

  return (
    <div className="flex-1 p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Obat-obatan</h1>
          <p className="text-muted-foreground">Kelola data obat dan stok farmasi</p>
        </div>
        <Button onClick={() => void handleOpenDialog()}>
          <Plus className="h-4 w-4 mr-2" />
          Tambah Obat
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Pill className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total Obat</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
                <Package className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.available}</p>
                <p className="text-xs text-muted-foreground">Tersedia</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-500/10">
                <TrendingDown className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.lowStock}</p>
                <p className="text-xs text-muted-foreground">Stok Rendah</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10">
                <XCircle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.outOfStock}</p>
                <p className="text-xs text-muted-foreground">Habis</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Cari obat..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Kategori</SelectItem>
                <SelectItem value="Obat Bebas">Obat Bebas</SelectItem>
                <SelectItem value="Obat Bebas Terbatas">Obat Bebas Terbatas</SelectItem>
                <SelectItem value="Obat Keras">Obat Keras</SelectItem>
                <SelectItem value="Obat Narkotika">Obat Narkotika</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="Tersedia">Tersedia</SelectItem>
                <SelectItem value="Stok Rendah">Stok Rendah</SelectItem>
                <SelectItem value="Habis">Habis</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Daftar Obat</CardTitle>
          <CardDescription>
            Menampilkan {filteredMedicines.length} dari {medicines.length} obat
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kode</TableHead>
                  <TableHead>Nama Obat</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Bentuk</TableHead>
                  <TableHead className="text-right">Stok</TableHead>
                  <TableHead className="text-right">Harga</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMedicines.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      Tidak ada data obat
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMedicines.map((medicine) => (
                    <TableRow key={medicine.id}>
                      <TableCell className="font-medium">{medicine.code}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{medicine.name}</p>
                          <p className="text-xs text-muted-foreground">{medicine.genericName}</p>
                        </div>
                      </TableCell>
                      <TableCell>{medicine.category}</TableCell>
                      <TableCell>{medicine.form}</TableCell>
                      <TableCell className="text-right">
                        <span className={medicine.stock <= medicine.minStock ? "text-destructive font-medium" : ""}>
                          {medicine.stock} {medicine.unit}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">{formatCurrency(medicine.price)}</TableCell>
                      <TableCell>{getStatusBadge(medicine.status)}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => void handleOpenDialog(medicine)}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => {
                                setDeletingMedicine(medicine)
                                setIsDeleteDialogOpen(true)
                              }}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Hapus
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingMedicine ? "Edit Obat" : "Tambah Obat Baru"}</DialogTitle>
            <DialogDescription>
              {editingMedicine ? "Ubah data obat" : "Masukkan data obat baru"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="code">Kode Obat</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  disabled
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Nama Obat</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Paracetamol 500mg"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="genericName">Nama Generik</Label>
                <Input
                  id="genericName"
                  value={formData.genericName}
                  onChange={(e) => setFormData({ ...formData, genericName: e.target.value })}
                  placeholder="Contoh: Paracetamol"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="manufacturer">Produsen</Label>
                <Input
                  id="manufacturer"
                  value={formData.manufacturer}
                  onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                  placeholder="Contoh: Kimia Farma"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Kategori</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value as Medicine["category"] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Obat Bebas">Obat Bebas</SelectItem>
                    <SelectItem value="Obat Bebas Terbatas">Obat Bebas Terbatas</SelectItem>
                    <SelectItem value="Obat Keras">Obat Keras</SelectItem>
                    <SelectItem value="Obat Narkotika">Obat Narkotika</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="form">Bentuk Sediaan</Label>
                <Select
                  value={formData.form}
                  onValueChange={(value) => setFormData({ ...formData, form: value as Medicine["form"] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Tablet">Tablet</SelectItem>
                    <SelectItem value="Kapsul">Kapsul</SelectItem>
                    <SelectItem value="Sirup">Sirup</SelectItem>
                    <SelectItem value="Injeksi">Injeksi</SelectItem>
                    <SelectItem value="Salep">Salep</SelectItem>
                    <SelectItem value="Tetes">Tetes</SelectItem>
                    <SelectItem value="Inhaler">Inhaler</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit">Satuan</Label>
                <Input
                  id="unit"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  placeholder="Contoh: Strip (10 tablet)"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="stock">Stok</Label>
                <Input
                  id="stock"
                  type="number"
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="minStock">Stok Minimum</Label>
                <Input
                  id="minStock"
                  type="number"
                  value={formData.minStock}
                  onChange={(e) => setFormData({ ...formData, minStock: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Harga (Rp)</Label>
                <Input
                  id="price"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="expiryDate">Tanggal Kadaluarsa</Label>
              <Input
                id="expiryDate"
                type="date"
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Deskripsi</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Keterangan obat..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleSave}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Hapus Obat
            </DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus obat <strong>{deletingMedicine?.name}</strong>?
              Tindakan ini tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
