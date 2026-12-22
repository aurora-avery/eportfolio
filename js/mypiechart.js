
window.onload = function() {

	// colors come from css/theme.css, so the chart follows dark and light mode
	function draw(animate) {
	var css = getComputedStyle(document.documentElement);
	var v = function(name) { return css.getPropertyValue(name).trim(); };


	// The chart sits in a half-width column, so use a legend with the
	// percentages inside the slices

	var chart = new CanvasJS.Chart("chartContainer", {
		animationEnabled: animate,
		backgroundColor: "transparent",
		//title: {
		//text: "Desktop Search Engine Market Share - 2016"
		//},
		toolTip: {
			backgroundColor: v("--page"),
			fontColor: v("--text"),
			fontFamily: "Quicksand, sans-serif",
			fontSize: 15,
			fontStyle: "normal",
			cornerRadius: 6,
			content: "{label}: <strong>{y}</strong>"
		},
		legend: {
			fontColor: v("--text"),
			fontFamily: "Quicksand, sans-serif",
			fontSize: 14,
			fontWeight: "normal",
			verticalAlign: "top",
			horizontalAlign: "left"
		},
		data: [{
			type: "pie",
			indexLabelFontColor: "#071314",
			indexLabelFontFamily: "Quicksand, sans-serif",
			indexLabelFontSize: 15,
			startAngle: 270,
			yValueFormatString: "##0\"%\"",
			indexLabel: "{y}",
			indexLabelPlacement: "inside",
			showInLegend: true,
			legendText: "{label} {y}",
			dataPoints: [
				{y: 10, color: "#d9e8a8", label: "Planning & Requirement Gathering"},
				{y: 25, color: "#7cc4e4", label: "Design"},
				{y: 40, color: "#9dc15b", label: "Development"},
				{y: 15, color: "#62cdbd", label: "Testing & QA"},
				{y: 10, color: "#3f7fa6", label: "Deployment"}
			]
		}]
	});
	chart.render();
	}

	draw(true);
	document.addEventListener("themechange", function() { draw(false); });

}
