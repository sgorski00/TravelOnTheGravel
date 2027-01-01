import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    CircularProgress,
    TextField,
    Typography,
} from '@mui/material'
import axios from 'axios'
import { useAuth } from '../auth/AuthContext'

export function LoginPage() {
    const { login, admin } = useAuth()
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [submitting, setSubmitting] = useState(false)

    if (admin) return <Navigate to="/" replace />

    async function handleSubmit(e: FormEvent) {
        e.preventDefault()
        setError(null)
        setSubmitting(true)
        try {
            await login(email, password)
            navigate('/', { replace: true })
        } catch (err) {
            if (err instanceof Error && err.message === 'NOT_ADMIN') {
                setError('To konto nie ma uprawnień administratora.')
            } else if (axios.isAxiosError(err) && err.response?.status === 401) {
                setError('Nieprawidłowy e-mail lub hasło.')
            } else {
                setError('Nie udało się zalogować. Spróbuj ponownie.')
            }
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <Box
            sx={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'grey.100',
            }}
        >
            <Card sx={{ width: 380, maxWidth: '90vw' }}>
                <CardContent>
                    <Typography variant="h5" component="h1" gutterBottom>
                        Panel administracyjny
                    </Typography>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                        Zaloguj się kontem administratora
                    </Typography>
                    <Box
                        component="form"
                        onSubmit={handleSubmit}
                        sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}
                    >
                        {error && <Alert severity="error">{error}</Alert>}
                        <TextField
                            label="E-mail"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            autoFocus
                            fullWidth
                        />
                        <TextField
                            label="Hasło"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            fullWidth
                        />
                        <Button type="submit" variant="contained" disabled={submitting} size="large">
                            {submitting ? <CircularProgress size={24} /> : 'Zaloguj'}
                        </Button>
                    </Box>
                </CardContent>
            </Card>
        </Box>
    )
}
