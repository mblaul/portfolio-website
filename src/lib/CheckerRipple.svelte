<script lang="ts">
	import { Shader, Group, Ripples, Perspective, DisplacementMap, Checkerboard, Pixelate } from 'shaders/svelte';

	type CssPx = number;
	type Degrees = number;
	type FractionOfBox = { x: number; y: number };
	type ZeroToOne = number;
	type ColorBand = { color: string; relativeLength: number };

	let {
		class: className = '',
		style = '',
		bandsFromInnermost = [
			{ color: '#FFFFFF', relativeLength: 1 },
			{ color: '#75B9C4', relativeLength: 1 },
			{ color: '#2C6E85', relativeLength: 1 },
			{ color: '#CC3600', relativeLength: 1 },
			{ color: '#B5480A', relativeLength: 1 },
			{ color: '#EB8B36', relativeLength: 1 }
		],
		squareSize = 40,
		boardRotation = 45,
		rippleOrigin = { x: 0.5, y: 0 },
		colorCyclesOnScreen = 5,
		outwardSpeed = 0.75,
		waveWarpAmount = 0.03,
		bandBleed = 0.5,
		tiltAwayFromViewer = 50,
		swingSideways = 12,
		zoomAfterTilt = 1.6,
		artPixelSize = 5,
		renderScale = 2,
		frameRate = 30
	}: {
		class?: string;
		style?: string;
		bandsFromInnermost?: ColorBand[];
		squareSize?: CssPx;
		boardRotation?: Degrees;
		rippleOrigin?: FractionOfBox;
		colorCyclesOnScreen?: number;
		outwardSpeed?: number;
		waveWarpAmount?: number;
		bandBleed?: ZeroToOne;
		tiltAwayFromViewer?: Degrees;
		swingSideways?: Degrees;
		zoomAfterTilt?: number;
		artPixelSize?: CssPx;
		renderScale?: number;
		frameRate?: number;
	} = $props();

	const TRANSPARENT = '#00000000';
	const DISPLACEMENT_REST_GREY = '#bcbcbc';
	const MINIMUM_RING_SOFTNESS = 0.0005;
	const DEGREES_TO_RADIANS = Math.PI / 180;
	const FULL_TURN = 2 * Math.PI;

	const libraryThicknessForCycleFraction = (fraction: number) => (1 - Math.cos(Math.PI * fraction)) / 2;
	const softestRingThatStillReachesFullStrength = (fraction: number) => 1 - Math.cos(Math.PI * fraction);
	const librarySoftnessForCycleFraction = (fraction: number, fadeWidth: number) =>
		Math.max(
			MINIMUM_RING_SOFTNESS,
			Math.min(
				Math.sin(Math.PI * fraction) * Math.sin(FULL_TURN * fadeWidth),
				softestRingThatStillReachesFullStrength(fraction)
			)
		);

	const sumOfLengths = (bands: ColorBand[]) => bands.reduce((sum, band) => sum + band.relativeLength, 0);

	const totalLength = $derived(sumOfLengths(bandsFromInnermost));
	const boardColor = $derived(bandsFromInnermost[bandsFromInnermost.length - 1].color);
	const ringLayersWidestFirst = $derived(
		bandsFromInnermost
			.slice(0, -1)
			.map((band, index) => {
				const coveredFraction = sumOfLengths(bandsFromInnermost.slice(0, index + 1)) / totalLength;
				const narrowerNeighbourFraction =
					Math.min(band.relativeLength, bandsFromInnermost[index + 1].relativeLength) / totalLength;
				const fadeWidth = Math.min(bandBleed / 6, narrowerNeighbourFraction / 2);
				return {
					color: band.color,
					thickness: libraryThicknessForCycleFraction(coveredFraction),
					phase: FULL_TURN - Math.PI * coveredFraction,
					softness: librarySoftnessForCycleFraction(coveredFraction, fadeWidth)
				};
			})
			.reverse()
	);

	const waveCount = $derived(colorCyclesOnScreen * bandsFromInnermost.length);
	const waveSpeed = $derived(outwardSpeed * bandsFromInnermost.length);
	const crestInMiddleOfEachBandPhase = $derived.by(() => {
		const phase = Math.PI / 2 - (3 * Math.PI * bandsFromInnermost.length) / 2;
		return ((phase % FULL_TURN) + FULL_TURN) % FULL_TURN;
	});

	let width = $state(0);
	let height = $state(0);

	const squaresAlongHeight = $derived(height && squareSize > 0 ? height / squareSize : 9);

	const boardEnlargementToCoverRotatedBox = $derived.by(() => {
		if (!width || !height) return 1;
		const aspect = Math.max(width / height, height / width);
		const radians = boardRotation * DEGREES_TO_RADIANS;
		return Math.abs(Math.cos(radians)) + aspect * Math.abs(Math.sin(radians));
	});

	const offsetPuttingColoredSquareOnOrigin = $derived.by(() => {
		if (!width || !height) return { x: 0, y: 0 };
		const aspect = width / height;
		const enlargement = boardEnlargementToCoverRotatedBox;
		const squareCount = squaresAlongHeight * enlargement;
		const radians = boardRotation * DEGREES_TO_RADIANS;
		const originFromShaderBottomLeftY = 1 - rippleOrigin.y;
		const shaderX = ((rippleOrigin.x - 0.5) / enlargement) * aspect;
		const shaderY = (originFromShaderBottomLeftY - 0.5) / enlargement;
		const boardU = (shaderX * Math.cos(radians) - shaderY * Math.sin(radians)) / aspect + 0.5;
		const boardV = shaderX * Math.sin(radians) + shaderY * Math.cos(radians) + 0.5;
		const originSquareX = boardU * aspect * squareCount;
		const originSquareY = (1 - boardV) * squareCount;
		const nearestSquareCentreY = Math.floor(originSquareY) + 0.5;
		let nearestSquareCentreX = Math.floor(originSquareX) + 0.5;
		const nearestSquareIsEmpty =
			(Math.floor(nearestSquareCentreX) + Math.floor(nearestSquareCentreY)) % 2 === 0;
		if (nearestSquareIsEmpty) nearestSquareCentreX += 1;
		return {
			x: -(nearestSquareCentreX - originSquareX) / (aspect * squareCount),
			y: (nearestSquareCentreY - originSquareY) / squareCount
		};
	});

	const devicePixelRatio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
	const artPixelInWholeDevicePixels = $derived(
		artPixelSize > 0 ? Math.max(1, Math.round(artPixelSize * devicePixelRatio)) : 0
	);

	const renderScaleKeepsBlocksEven = $derived(
		renderScale > 1 && artPixelInWholeDevicePixels > 0 && artPixelInWholeDevicePixels % renderScale === 0
	);
	const appliedRenderScale = $derived(renderScaleKeepsBlocksEven ? renderScale : 1);

	const MAX_BUFFER_SIZE_NUDGE = 8;
	const isWholeDevicePixel = (devicePixels: number) =>
		Math.abs(devicePixels - Math.round(devicePixels)) < 1e-6;
	const nearestSizeWithWholeCanvasBuffer = (size: CssPx) => {
		const start = Math.ceil(size);
		for (let candidate = start; candidate < start + MAX_BUFFER_SIZE_NUDGE; candidate++) {
			if (isWholeDevicePixel(candidate * devicePixelRatio)) return candidate;
		}
		return start;
	};
	const stageWidth = $derived(width ? nearestSizeWithWholeCanvasBuffer(width / appliedRenderScale) : 0);
	const stageHeight = $derived(height ? nearestSizeWithWholeCanvasBuffer(height / appliedRenderScale) : 0);

	const pixelateCellsAlongLongestEdge = $derived.by(() => {
		if (!artPixelInWholeDevicePixels) return 0;
		const longestEdgeInRenderedPixels = Math.max(stageWidth, stageHeight) * devicePixelRatio;
		return longestEdgeInRenderedPixels / (artPixelInWholeDevicePixels / appliedRenderScale);
	});
</script>

<div class="ripple-root {className}" {style} bind:clientWidth={width} bind:clientHeight={height}>
	<div
		class="reduced-resolution-stage"
		style:width="{stageWidth}px"
		style:height="{stageHeight}px"
		style:transform={appliedRenderScale > 1 ? `scale(${appliedRenderScale})` : undefined}
	>
		<Shader style="display:block;width:100%;height:100%" colorSpace="srgb" frameRateCap={frameRate}>
			<Perspective
				id="wave-heights"
				visible={false}
				tilt={tiltAwayFromViewer}
				pan={swingSideways}
				zoom={zoomAfterTilt}
				edges="mirror"
			>
				<Ripples
					center={rippleOrigin}
					colorA="#ffffff"
					colorB={DISPLACEMENT_REST_GREY}
					frequency={waveCount}
					softness={1}
					thickness={0.5}
					phase={crestInMiddleOfEachBandPhase}
					speed={waveSpeed}
				/>
			</Perspective>

			<Group>
				<DisplacementMap
					source="wave-heights"
					channelMode="directional"
					angle={90}
					amount={waveWarpAmount}
					edges="mirror"
				>
					<Perspective tilt={tiltAwayFromViewer} pan={swingSideways} zoom={zoomAfterTilt} edges="mirror">
						<Group>
							<Checkerboard
								id="board"
								colorA={TRANSPARENT}
								colorB={boardColor}
								cells={squaresAlongHeight * boardEnlargementToCoverRotatedBox}
								softness={0}
								transform={{
									rotation: boardRotation,
									scale: boardEnlargementToCoverRotatedBox,
									offsetX: offsetPuttingColoredSquareOnOrigin.x,
									offsetY: offsetPuttingColoredSquareOnOrigin.y
								}}
							/>

							{#each ringLayersWidestFirst as layer (layer.color)}
								<Ripples
									center={rippleOrigin}
									colorA={layer.color}
									colorB={TRANSPARENT}
									frequency={colorCyclesOnScreen}
									softness={layer.softness}
									thickness={layer.thickness}
									phase={layer.phase}
									speed={outwardSpeed}
									maskSource="board"
									maskType="alpha"
								/>
							{/each}
						</Group>
					</Perspective>
				</DisplacementMap>
			</Group>

			{#if pixelateCellsAlongLongestEdge > 0}
				<Pixelate scale={pixelateCellsAlongLongestEdge} />
			{/if}
		</Shader>
	</div>
</div>

<style>
	.ripple-root {
		overflow: hidden;
	}

	.reduced-resolution-stage {
		position: absolute;
		top: 0;
		left: 0;
		transform-origin: 0 0;
	}

	.reduced-resolution-stage :global(canvas) {
		image-rendering: pixelated;
	}
</style>
