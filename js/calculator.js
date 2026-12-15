function calc() {
    var credithours1 = document.forms["calc1"]["credithours1"].valueAsNumber;
	var credithours2 = document.forms["calc1"]["credithours2"].valueAsNumber;
	var studenttype = document.forms["calc1"]["studenttype"].value;
	var totalcredits = credithours1 + credithours2
	if (studenttype == 1) {
		var tuition = (credithours1 * 119) + (credithours2 * 200) + (totalcredits * 24) + 110;
	}
	else if (studenttype == 2) {
		var tuition = (credithours1 * 208) + (credithours2 * 265) + ((credithours1 +  credithours2) * 24) + 110;
	}
	else if (studenttype == 3) {
		var tuition = (credithours1 * 301) + (credithours2 * 350) + ((credithours1 +  credithours2) * 24) + 110;
	}
	document.getElementById("outputarea").innerHTML = "Total tuition cost: $" + tuition.toFixed(2);
}