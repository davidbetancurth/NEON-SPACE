package com.davidbetancurth.neonspace

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlin.math.abs
import kotlin.random.Random

private val Space = Color(0xFF070817)
private val NeonCyan = Color(0xFF00F5FF)
private val NeonPink = Color(0xFFFF2BD6)
private val NeonYellow = Color(0xFFFFE45E)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = android.graphics.Color.rgb(7, 8, 23)
        window.navigationBarColor = android.graphics.Color.rgb(7, 8, 23)
        setContent {
            MaterialTheme {
                NeonSpaceGame()
            }
        }
    }
}

private data class Gate(var x: Float, val gapCenter: Float, var passed: Boolean = false)

@Composable
private fun NeonSpaceGame() {
    var started by remember { mutableStateOf(false) }
    var gameOver by remember { mutableStateOf(false) }
    var holding by remember { mutableStateOf(false) }
    var score by remember { mutableIntStateOf(0) }
    var best by remember { mutableIntStateOf(0) }
    var shipY by remember { mutableFloatStateOf(0.5f) }
    var velocity by remember { mutableFloatStateOf(0f) }
    var worldWidth by remember { mutableFloatStateOf(1f) }
    var worldHeight by remember { mutableFloatStateOf(1f) }
    val gates = remember { mutableStateListOf<Gate>() }
    val stars = remember { List(55) { Offset(Random.nextFloat(), Random.nextFloat()) } }

    fun resetGame() {
        score = 0
        shipY = 0.5f
        velocity = 0f
        gates.clear()
        gates.add(Gate(worldWidth + 180f, 0.42f))
        gates.add(Gate(worldWidth + 650f, 0.62f))
        gameOver = false
        started = true
    }

    LaunchedEffect(started, gameOver) {
        var lastSpawn = 0f
        while (started && !gameOver) {
            val dt = 0.016f
            val shipX = worldWidth * 0.23f
            val shipRadius = 17f
            val speed = 250f + score * 5f

            velocity += if (holding) -850f * dt else 720f * dt
            velocity = velocity.coerceIn(-390f, 390f)
            shipY = (shipY + velocity * dt / worldHeight.coerceAtLeast(1f)).coerceIn(0.04f, 0.96f)

            gates.forEach { gate ->
                gate.x -= speed * dt
                val gap = worldHeight * 0.27f
                val center = gate.gapCenter * worldHeight
                val topEnd = center - gap / 2f
                val bottomStart = center + gap / 2f
                val shipPixelY = shipY * worldHeight

                if (shipX + shipRadius > gate.x && shipX - shipRadius < gate.x + 34f) {
                    if (shipPixelY - shipRadius < topEnd || shipPixelY + shipRadius > bottomStart) {
                        gameOver = true
                    }
                }
                if (!gate.passed && gate.x + 34f < shipX) {
                    gate.passed = true
                    score += 1
                    best = maxOf(best, score)
                }
            }
            gates.removeAll { it.x < -60f }
            lastSpawn += dt
            if (lastSpawn > 1.8f) {
                val center = Random.nextFloat().coerceIn(0.28f, 0.72f)
                gates.add(Gate(worldWidth + 50f, center))
                lastSpawn = 0f
            }
            if (shipY <= 0.041f || shipY >= 0.959f) gameOver = true
            delay(16)
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Space)
            .pointerInput(started, gameOver) {
                detectTapGestures(
                    onPress = {
                        if (started && !gameOver) {
                            holding = true
                            tryAwaitRelease()
                            holding = false
                        }
                    }
                )
            }
    ) {
        Canvas(Modifier.fillMaxSize()) {
            worldWidth = size.width
            worldHeight = size.height

            // Estrellas y líneas de velocidad.
            stars.forEachIndexed { index, star ->
                drawCircle(
                    color = if (index % 4 == 0) NeonPink.copy(alpha = 0.8f) else Color.White.copy(alpha = 0.45f),
                    radius = if (index % 5 == 0) 2.2f else 1.2f,
                    center = Offset(star.x * size.width, star.y * size.height)
                )
            }
            for (i in 1..5) {
                val y = size.height * i / 6f
                drawLine(Color(0xFF15234A), Offset(0f, y), Offset(size.width, y), 1f)
            }

            // Puertas de obstáculos.
            gates.forEach { gate ->
                val gap = size.height * 0.27f
                val center = gate.gapCenter * size.height
                val topHeight = center - gap / 2f
                val bottomY = center + gap / 2f
                drawRect(NeonPink.copy(alpha = 0.18f), Offset(gate.x - 5f, 0f), Size(44f, topHeight))
                drawRect(NeonPink, Offset(gate.x, 0f), Size(34f, topHeight))
                drawRect(NeonPink.copy(alpha = 0.18f), Offset(gate.x - 5f, bottomY), Size(44f, size.height - bottomY))
                drawRect(NeonPink, Offset(gate.x, bottomY), Size(34f, size.height - bottomY))
                drawLine(Color.White.copy(alpha = 0.75f), Offset(gate.x + 4f, topHeight), Offset(gate.x + 30f, topHeight), 2f)
                drawLine(Color.White.copy(alpha = 0.75f), Offset(gate.x + 4f, bottomY), Offset(gate.x + 30f, bottomY), 2f)
            }

            // Nave triangular con brillo.
            val x = size.width * 0.23f
            val y = shipY * size.height
            val ship = Path().apply {
                moveTo(x + 24f, y)
                lineTo(x - 19f, y - 15f)
                lineTo(x - 11f, y)
                lineTo(x - 19f, y + 15f)
                close()
            }
            drawPath(ship, NeonCyan.copy(alpha = 0.25f), style = Stroke(width = 12f, cap = StrokeCap.Round))
            drawPath(ship, NeonCyan)
            drawCircle(NeonYellow, 4f, Offset(x - 5f, y))
            if (holding && started && !gameOver) {
                drawLine(NeonYellow, Offset(x - 22f, y), Offset(x - 43f, y), 4f, cap = StrokeCap.Round)
            }
        }

        Column(
            modifier = Modifier.fillMaxWidth().padding(top = 22.dp, start = 22.dp, end = 22.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text("NEON-SPACE", color = NeonCyan, fontSize = 27.sp, fontWeight = FontWeight.Black, letterSpacing = 4.sp)
            Spacer(Modifier.height(8.dp))
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text("PUNTOS  $score", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                Text("RÉCORD  $best", color = NeonYellow, fontWeight = FontWeight.Bold, fontSize = 16.sp)
            }
        }

        if (!started || gameOver) {
            Column(
                modifier = Modifier.align(Alignment.Center).padding(28.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    if (gameOver) "¡FIN DEL VUELO!" else "PREPÁRATE",
                    color = if (gameOver) NeonPink else NeonCyan,
                    fontSize = 29.sp,
                    fontWeight = FontWeight.Black,
                    letterSpacing = 2.sp
                )
                Spacer(Modifier.height(12.dp))
                Text(
                    if (gameOver) "Puntuación: $score" else "Pilota entre los obstáculos",
                    color = Color.White,
                    fontSize = 17.sp
                )
                Spacer(Modifier.height(8.dp))
                Text("Mantén pulsado para subir · Suelta para bajar", color = Color.LightGray, fontSize = 13.sp)
                Spacer(Modifier.height(22.dp))
                Button(
                    onClick = { resetGame() },
                    colors = ButtonDefaults.buttonColors(containerColor = NeonCyan, contentColor = Space)
                ) {
                    Text(if (gameOver) "VOLVER A JUGAR" else "INICIAR", fontWeight = FontWeight.Black)
                }
            }
        }

        if (started && !gameOver) {
            Text(
                "MANTÉN PULSADO PARA SUBIR",
                modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = 26.dp),
                color = Color.White.copy(alpha = 0.55f),
                fontSize = 11.sp,
                letterSpacing = 2.sp
            )
        }
    }
}
