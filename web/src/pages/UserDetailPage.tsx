import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    CircularProgress,
    Divider,
    Stack,
    Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { getUser } from '../api/admin'
import type { AdminUserDetail } from '../types'

export function UserDetailPage() {
    const { id } = useParams()
    const navigate = useNavigate()
    const [user, setUser] = useState<AdminUserDetail | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    useEffect(() => {
        if (!id) return
        let active = true
        setLoading(true)
        setError(false)
        getUser(Number(id))
            .then((data) => {
                if (active) setUser(data)
            })
            .catch(() => {
                if (active) setError(true)
            })
            .finally(() => {
                if (active) setLoading(false)
            })
        return () => {
            active = false
        }
    }, [id])

    return (
        <>
            <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/users')} sx={{ mb: 2 }}>
                Wróć do listy
            </Button>

            {loading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                    <CircularProgress />
                </Box>
            )}

            {error && <Alert severity="error">Nie udało się pobrać danych użytkownika.</Alert>}

            {user && !loading && !error && (
                <Card sx={{ maxWidth: 560 }}>
                    <CardContent>
                        <Typography variant="h5" gutterBottom>
                            {user.username}
                        </Typography>
                        <Stack spacing={1.5} sx={{ mt: 2 }}>
                            <Row label="E-mail" value={user.email} />
                            <Divider />
                            <Row label="Rola" value={user.role} />
                            <Divider />
                            <Row label="Status" value={user.blocked ? 'Zablokowany' : 'Aktywny'} />
                            <Divider />
                            <Row label="Profil publiczny" value={user.isPublic ? 'Tak' : 'Nie'} />
                            <Divider />
                            <Row label="Liczba podróży" value={String(user.tripCount)} />
                            <Divider />
                            <Row label="Zarejestrowano" value={new Date(user.createdAt).toLocaleString('pl-PL')} />
                        </Stack>
                    </CardContent>
                </Card>
            )}
        </>
    )
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
            <Typography color="text.secondary">{label}</Typography>
            <Typography sx={{ fontWeight: 500 }}>{value}</Typography>
        </Box>
    )
}
