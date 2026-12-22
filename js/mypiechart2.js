
window.onload = function() {

	// colors come from css/theme.css, so the chart follows dark and light mode
	function draw(animate) {
	var css = getComputedStyle(document.documentElement);
	var v = function(name) { return css.getPropertyValue(name).trim(); };


	// Phones are too narrow for labels around the pie, so use a legend with the
	// percentages inside the slices there
	var small = window.innerWidth < 600;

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
			indexLabelFontColor: small ? "#071314" : v("--text"),
			indexLabelFontFamily: "Quicksand, sans-serif",
			indexLabelFontSize: 15,
			indexLabelMaxWidth: 150,
			indexLabelLineColor: v("--input-line"),
			startAngle: 270,
			yValueFormatString: "##0\"%\"",
			indexLabel: small ? "{y}" : "{label} {y}",
			indexLabelPlacement: small ? "inside" : "outside",
			showInLegend: small,
			legendText: "{label} {y}",
			dataPoints: [
				{y: 6, color: "#8fa9a6", label: "Other"},
				{y: 5, color: "#d9e8a8", label: "Inadequate employee training"},
				{y: 8, color: "#2f8f86", label: "Inadequate security systems available"},
				{y: 15, color: "#62cdbd", label: "Rushing and making a mistake"},
				{y: 20, color: "#3f7fa6", label: "Tiredness"},
				{y: 23, color: "#9dc15b", label: "Using a mobile device"},
				{y: 23, color: "#7cc4e4", label: "Being pressured or stressed"}
			]
		}]
	});
	chart.render();
	}

	draw(true);
	document.addEventListener("themechange", function() { draw(false); });

}
