/** @jsxImportSource @mvtjs/pixi */

import { type Container, Graphics } from 'pixi.js';
import { createComputed } from '@mvtjs/utils';
import { List } from '@mvtjs/pixi';
import { isTouchDevice } from '@mvtjs/game-kit/device';
import { type ArcadeControls, createControlPrompt } from '@mvtjs/game-kit/input';
import { ArcadeControlsInputView, DragInputView } from '@mvtjs/game-kit/input/pixi';
import { OverlayView } from '@mvtjs/game-kit/shared';
import type { MusicChip, SfxChip } from '@mvtjs/game-kit/sound';
import { ARENA_WIDTH, textures } from '../data';
import type { GameModel, GamePhase } from '../models';
import { AudioView } from './audio-view';
import { BombFlashView } from './bomb-flash-view';
import { BossHealthView } from './boss-health-view';
import { BossView } from './boss-view';
import { BulletLayerView } from './bullet-layer-view';
import { CityView } from './city-view';
import { EnemyView } from './enemy-view';
import { ExplosionView } from './explosion-view';
import { HitboxView } from './hitbox-view';
import { HudView } from './hud-view';
import { ItemView } from './item-view';
import { LockOnView } from './lock-on-view';
import { RainView } from './rain-view';
import { TrafficView } from './traffic-view';
import { ShipView } from './ship-view';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from './view-constants';
import { VolleyRingView } from './volley-ring-view';
import { VolleyView } from './volley-view';
import { WarningView } from './warning-view';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface GameViewBindings {
    model: GameModel;
    /** The chip the game's music plays on. It is the view's output, not model state, so the view reads it once. */
    music: MusicChip<'audio90'>;
    /** The chip the game's sound effects play on, read once as `music` is. */
    sfx: SfxChip<'audio90'>;
    /**
     * The best score in the Arcade's table for the game, from everyone who
     * has played it. The HUD's "HI" shows it, or this session's best if that
     * is higher. Absent outside the Arcade: "HI" is this session's best.
     */
    bestScore?: () => number;
    /** The arcade controls, which the host passes to the game as it starts. */
    controls: ArcadeControls;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The whole game. The top-level view, so it takes the model itself and wires
 * each leaf view's bindings to it.
 *
 * Layered back to front: the city, its traffic and the rain; everything
 * flying; the volley, its ring and its crosshairs; then the enemy bullets
 * above every enemy and the volley, so none is ever hidden; then the
 * hitbox, the HUD and the overlays. Each pool of game objects is a `<List>` over the
 * model's slot list. The three bullet fields are far larger, so each is one
 * `BulletLayerView`, reading its field by index.
 */
export function GameView(bindings: GameViewBindings): Container {
    const { model, music, sfx, bestScore = () => 0, controls } = bindings;
    const { scoring, ship, boss, stage, volley, enemyBullets, playerShots, gems } = model;
    const tex = textures.get();
    const arenaMask = new Graphics().rect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT).fill(0xffffff);
    const restartHint = createControlPrompt({
        controls,
        control: 'restart',
        text: (name) => `Press ${name} to play again`,
        touchText: 'Tap to play again',
    });
    const overlayText = createComputed({
        watch: { phase: () => model.phase, restartHint },
        compute: (current) => describePhase(current.phase, model.tallyBonus, current.restartHint),
    });

    return (
        <container>
            {/* The keys, or the host's Focus and Bomb buttons. Letting go of Focus also releases the volley, if it is locked on */}
            <ArcadeControlsInputView
                controls={controls}
                onXDirectionChanged={(direction) => { model.headingX = direction; }}
                onYDirectionChanged={(direction) => { model.headingY = direction; }}
                onPrimaryButtonChanged={(pressed) => {
                    model.isFocusing = pressed;
                    if (!pressed) model.releaseVolley();
                }}
                onSecondaryPressed={model.dropBomb}
                onRestartPressed={model.startNewRun}
            />
            {/* Behind everything, so the overlay takes its own taps; it reaches past the screen, to the touch controls' space */}
            <DragInputView
                isEnabled={isTouchDevice()}
                x={-SCREEN_WIDTH * 2}
                y={-SCREEN_HEIGHT}
                width={SCREEN_WIDTH * 5}
                height={SCREEN_HEIGHT * 4}
                fromX={() => ship.x}
                fromY={() => ship.y}
                minX={ship.minX}
                maxX={ship.maxX}
                minY={ship.minY}
                maxY={ship.maxY}
                gain={DRAG_GAIN}
                onDragged={(x, y) => {
                    model.targetX = x;
                    model.targetY = y;
                }}
                onLifted={() => {
                    model.targetX = undefined;
                    model.targetY = undefined;
                }}
            />
            <AudioView
                music={music}
                sfx={sfx}
                phase={() => model.phase}
                extendsEarned={() => scoring.extendsEarned}
                isBombing={() => model.isBombing}
                warningElapsedMs={() => model.warningElapsedMs}
                bossPhase={() => boss.phase}
                bossMsSinceHit={() => boss.msSinceHit}
                // The guns fire through the tally too, but their blips stay quiet under its jingle
                isFiring={() => model.phase === 'playing' && ship.isAlive}
                isFocused={() => ship.isFocused}
                explosionsStarted={() => model.explosionsStarted}
                lastExplosionSize={() => model.lastExplosionSize}
                itemsCollected={() => model.itemsCollected}
                lastItemKind={() => model.lastItemKind}
                gemsCollected={() => model.gemsCollected}
                isVolleyFilling={() => volley.isFilling}
                volleyCharge={() => volley.charge}
                isVolleyRingUp={() => volley.isRingUp}
                volleyShieldHits={() => volley.shieldHits}
                volleyPhase={() => volley.phase}
                volleyLockProgress={() => volley.lockProgress}
                volleysFired={() => volley.volleysFired}
                volleyBursts={() => volley.burstCount}
                volleyBurstX={() => volley.burstX}
                shipX={() => ship.x}
                bossX={() => boss.x}
                lastExplosionX={() => model.lastExplosionX}
                arenaWidth={ARENA_WIDTH}
            />
            {/* The arena, clipped to the screen and shaken by bombs and the boss's death */}
            <container mask={arenaMask}>
                {arenaMask}
                <container x={() => shakeX(model)} y={() => shakeY(model)}>
                    <CityView
                        scrollY={() => stage.scrollY}
                        timeMs={() => stage.timeMs}
                        width={SCREEN_WIDTH}
                        height={SCREEN_HEIGHT}
                    />
                    <TrafficView scrollY={() => stage.scrollY} timeMs={() => stage.timeMs} height={SCREEN_HEIGHT} />
                    <List items={model.groundEnemies.slots}>
                        {(slot) => (
                            <EnemyView
                                texture={() => tex.enemy[slot().value.kind]}
                                x={() => slot().value.x}
                                y={() => slot().value.y}
                                msSinceHit={() => slot().value.msSinceHit}
                                hasShadow={false}
                            />
                        )}
                    </List>
                    <RainView timeMs={() => stage.timeMs} width={SCREEN_WIDTH} height={SCREEN_HEIGHT} />

                    {/*
                      * Each field's own methods are the layer's query bindings, passed
                      * as they are: no wrapping closure, at thousands of reads a frame.
                      */}
                    <BulletLayerView
                        capacity={gems.capacity}
                        textures={{ gem: tex.gem }}
                        width={SCREEN_WIDTH}
                        height={SCREEN_HEIGHT}
                        count={() => gems.count}
                        xAt={gems.xOf}
                        yAt={gems.yOf}
                        kindAt={gemKind}
                    />
                    <BulletLayerView
                        capacity={playerShots.capacity}
                        textures={tex.shot}
                        width={SCREEN_WIDTH}
                        height={SCREEN_HEIGHT}
                        alpha={0.55}
                        count={() => playerShots.count}
                        xAt={playerShots.xOf}
                        yAt={playerShots.yOf}
                        kindAt={playerShots.kindOf}
                        angleAt={playerShots.angleOf}
                    />

                    <List items={model.airEnemies.slots}>
                        {(slot) => (
                            <EnemyView
                                texture={() => tex.enemy[slot().value.kind]}
                                x={() => slot().value.x}
                                y={() => slot().value.y}
                                msSinceHit={() => slot().value.msSinceHit}
                                hasShadow
                            />
                        )}
                    </List>
                    <BossView
                        x={() => boss.x}
                        y={() => boss.y}
                        isShown={() => boss.phase !== 'absent' && boss.phase !== 'defeated'}
                        isExploding={() => boss.phase === 'exploding'}
                        attackIndex={() => boss.attackIndex}
                        msSinceHit={() => boss.msSinceHit}
                        stepCount={() => model.stepCount}
                    />
                    <List items={model.items.slots}>
                        {(slot) => (
                            <ItemView
                                kind={() => slot().value.kind}
                                x={() => slot().value.x}
                                y={() => slot().value.y}
                                ageMs={() => slot().value.ageMs}
                            />
                        )}
                    </List>
                    <ShipView
                        x={() => ship.x}
                        y={() => ship.y}
                        isAlive={() => ship.isAlive}
                        invulnerableMs={() => ship.invulnerableMs}
                        stepCount={() => model.stepCount}
                    />
                    <List items={model.explosions.slots}>
                        {(slot) => (
                            <ExplosionView
                                size={() => slot().value.size}
                                x={() => slot().value.x}
                                y={() => slot().value.y}
                                progress={() => slot().value.progress}
                            />
                        )}
                    </List>
                    <VolleyView
                        isFlying={() => volley.phase === 'flying'}
                        progress={() => volley.flightProgress}
                        launchX={() => volley.launchX}
                        launchY={() => volley.launchY}
                        launchAngle={() => volley.launchAngle}
                        launchRadius={() => volley.launchRadius}
                        shotCount={volley.shotCount}
                        hasShotAt={volley.hasShotAt}
                        targetX={() => volley.targetX}
                        targetY={() => volley.targetY}
                        burstX={() => volley.burstX}
                        burstY={() => volley.burstY}
                        msSinceBurst={() => volley.msSinceBurst}
                    />
                    <VolleyRingView
                        isShown={() => volley.isRingUp}
                        x={() => ship.x}
                        y={() => ship.y}
                        radius={() => volley.ringRadius}
                        angle={() => volley.ringAngle}
                        shotCount={volley.shotCount}
                        hasShotAt={volley.hasShotAt}
                        hitX={() => volley.shieldHitX}
                        hitY={() => volley.shieldHitY}
                        msSinceHit={() => volley.msSinceShieldHit}
                    />
                    <LockOnView
                        isShown={() => volley.phase === 'locking' || volley.phase === 'locked'}
                        progress={() => volley.lockProgress}
                        fromX={() => ship.x}
                        fromY={() => ship.y}
                        x={() => volley.targetX}
                        y={() => volley.targetY}
                        targetRadius={() => volley.targetRadius}
                        stepCount={() => model.stepCount}
                    />

                    <BulletLayerView
                        capacity={enemyBullets.capacity}
                        textures={tex.bullet}
                        width={SCREEN_WIDTH}
                        height={SCREEN_HEIGHT}
                        count={() => enemyBullets.count}
                        xAt={enemyBullets.xOf}
                        yAt={enemyBullets.yOf}
                        kindAt={enemyBullets.kindOf}
                        angleAt={enemyBullets.angleOf}
                        ageAt={enemyBullets.ageOf}
                    />
                    <HitboxView
                        x={() => ship.x}
                        y={() => ship.y}
                        isShown={() => ship.isFocused}
                        radius={ship.hitRadius}
                    />
                    <BombFlashView
                        isBombing={() => model.isBombing}
                        elapsedMs={() => model.bombElapsedMs}
                        x={() => ship.x}
                        y={() => ship.y}
                        width={SCREEN_WIDTH}
                        height={SCREEN_HEIGHT}
                    />
                </container>
            </container>

            <BossHealthView
                isShown={() => boss.phase === 'attacking'}
                healthFraction={() => boss.healthFraction}
                attacksLeft={() => boss.attackCount - boss.attackIndex - 1}
                timeLeftMs={() => boss.attackTimeLeftMs}
                width={SCREEN_WIDTH}
            />
            <HudView
                score={() => scoring.score}
                highScore={() => Math.max(scoring.highScore, bestScore())}
                lives={() => model.lives}
                bombs={() => model.bombs}
                chain={() => scoring.chain}
                chainFraction={() => scoring.chainFraction}
                volleyCharge={() => volley.charge}
                isVolleyCharged={() => volley.phase !== 'charging' && volley.phase !== 'flying'}
                loop={() => model.loop}
                stepCount={() => model.stepCount}
                width={SCREEN_WIDTH}
                height={SCREEN_HEIGHT}
            />
            <WarningView elapsedMs={() => model.warningElapsedMs} width={SCREEN_WIDTH} height={SCREEN_HEIGHT} />
            <OverlayView
                font="pixel"
                width={SCREEN_WIDTH}
                height={SCREEN_HEIGHT}
                isVisible={() => model.phase === 'tally' || model.phase === 'game-over' || model.phase === 'all-clear'}
                text={overlayText}
                onPressed={model.startNewRun}
            />
        </container>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many times as far as the finger slides a drag flies the ship, so the finger needn't cross the whole arena. */
const DRAG_GAIN = 1.5;

function describePhase(phase: GamePhase, tallyBonus: number, restartHint: string): string {
    switch (phase) {
        case 'tally': return `STAGE CLEAR\n\nBOMB BONUS ${tallyBonus}`;
        case 'game-over': return `GAME OVER\n\n${restartHint}`;
        case 'all-clear': return `ALL CLEAR!\n\nThe storm is over.\n\n${restartHint}`;
        default: return '';
    }
}

/** Gems are all one kind, so their layer has one texture. */
function gemKind(): 'gem' {
    return 'gem';
}

/** How hard the arena shakes: while a bomb goes off, and while the boss explodes. */
function shakeAmount(model: GameModel): number {
    if (model.boss.phase === 'exploding') return 3;
    if (model.isBombing) return Math.max(0, 3 * (1 - model.bombElapsedMs / 600));
    return 0;
}

// Whole pixels, so the pixel art stays crisp; driven by the step count, so a
// replay shakes the same way.
function shakeX(model: GameModel): number {
    return Math.round(Math.sin(model.stepCount * 2.1) * shakeAmount(model));
}

function shakeY(model: GameModel): number {
    return Math.round(Math.cos(model.stepCount * 1.7) * shakeAmount(model));
}
